"""
Reproducible static build-time GLB combination generator for Hortizi AR.

Usage (Blender headless):
  blender --background --python scripts/build_modular_combos.py -- \
    --combos areca_palm:dark_ribbed_ceramic_21 areca_palm:harlequin_ceramic_40 \
    --max-texture-size 1024 \
    --jpeg-quality 88

Design goals:
- Keeps all modular source GLBs untouched.
- Attaches the plant root at the planter's `plant_anchor` node (no plant resizing).
- Deduplicates identical materials and embedded images (e.g. shared UV atlases).
- Resizes oversized embedded textures to --max-texture-size for mobile delivery,
  re-encoding opaque textures as JPEG so files stay within 1-3 MB.
- Exports native-AR-compatible GLBs WITHOUT required Draco compression
  (extensionsRequired == []).
"""

import bpy
import hashlib
import json
import os
import sys
from mathutils import Vector

REPO_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
CATALOG_PATH = os.path.join(REPO_ROOT, "public", "models", "modular", "catalog.json")
COMBOS_DIR = os.path.join(REPO_ROOT, "public", "models", "modular", "combos")
PUBLIC_DIR = os.path.join(REPO_ROOT, "public")


def parse_args():
    argv = sys.argv
    if "--" in argv:
        argv = argv[argv.index("--") + 1:]
    else:
        argv = []

    combos = []
    max_tex = 1024
    jpeg_quality = 88
    draco = False
    tangents = False
    i = 0
    while i < len(argv):
        a = argv[i]
        if a == "--combos":
            i += 1
            while i < len(argv) and not argv[i].startswith("--"):
                combos.append(argv[i])
                i += 1
            continue
        elif a == "--max-texture-size" and i + 1 < len(argv):
            max_tex = int(argv[i + 1])
            i += 2
        elif a == "--jpeg-quality" and i + 1 < len(argv):
            jpeg_quality = int(argv[i + 1])
            i += 2
        elif a == "--draco":
            draco = True
            i += 1
        elif a == "--tangents":
            tangents = True
            i += 1
        else:
            i += 1

    if not combos:
        combos = [
            "areca_palm:dark_ribbed_ceramic_21",
            "areca_palm:harlequin_ceramic_40",
        ]
    return combos, max_tex, jpeg_quality, draco, tangents


def strip_blender_suffix(name):
    parts = name.rsplit(".", 1)
    if len(parts) == 2 and parts[1].isdigit() and len(parts[1]) == 3:
        return parts[0]
    return name


def hash_image_pixels(img):
    """Fast content hash using packed bytes if available, else downsampled pixel sample."""
    if img.packed_file is not None and len(img.packed_file.data) > 0:
        return hashlib.sha256(img.packed_file.data).hexdigest()
    w, h = img.size[0], img.size[1]
    px = list(img.pixels[: min(4096, w * h * 4)])
    sig = f"{w}x{h}:" + ",".join(f"{v:.3f}" for v in px[::64])
    return hashlib.sha256(sig.encode("utf-8")).hexdigest()


def deduplicate_images():
    """Re-point Image Texture nodes referencing duplicate packed images to a single datablock."""
    canonical_by_hash = {}
    remaps = {}
    for img in list(bpy.data.images):
        if img.name == "Render Result" or img.size[0] == 0:
            continue
        h = hash_image_pixels(img)
        if h in canonical_by_hash:
            remaps[img] = canonical_by_hash[h]
        else:
            canonical_by_hash[h] = img

    if not remaps:
        return 0

    for mat in bpy.data.materials:
        if not mat.node_tree:
            continue
        for node in mat.node_tree.nodes:
            if node.type == 'TEX_IMAGE' and node.image in remaps:
                old = node.image
                node.image = remaps[old]
                print(f"    Dedup image in mat {mat.name!r}: {old.name!r} -> {node.image.name!r}")

    for old in list(remaps.keys()):
        if old.users == 0:
            bpy.data.images.remove(old)
    return len(remaps)


def deduplicate_materials():
    """Collapse duplicate material datablocks (e.g. arch75_024_002.001 -> arch75_024_002)."""
    by_base = {}
    remaps = {}
    # Prefer the unsuffixed material name as canonical
    mats_sorted = sorted(bpy.data.materials, key=lambda m: (m.name != strip_blender_suffix(m.name), m.name))
    for mat in mats_sorted:
        base = strip_blender_suffix(mat.name)
        if base in by_base:
            canon = by_base[base]
            # Verify base colors / metallic / roughness / texture image names match
            if materials_equivalent(canon, mat):
                remaps[mat] = canon
        else:
            by_base[base] = mat

    if not remaps:
        return 0

    for obj in bpy.data.objects:
        if obj.type != 'MESH':
            continue
        for slot in obj.material_slots:
            if slot.material in remaps:
                print(f"    Dedup material on {obj.name!r}: {slot.material.name!r} -> {remaps[slot.material].name!r}")
                slot.material = remaps[slot.material]

    for old in list(remaps.keys()):
        if old.users == 0:
            bpy.data.materials.remove(old)
    return len(remaps)


def materials_equivalent(a, b):
    if not (a.node_tree and b.node_tree):
        return False
    pa = a.node_tree.nodes.get("Principled BSDF")
    pb = b.node_tree.nodes.get("Principled BSDF")
    if not (pa and pb):
        return False
    for sock in ("Base Color", "Metallic", "Roughness"):
        ia = pa.inputs.get(sock)
        ib = pb.inputs.get(sock)
        if ia is None or ib is None:
            continue
        if ia.is_linked != ib.is_linked:
            return False
        if not ia.is_linked:
            va = ia.default_value
            vb = ib.default_value
            if hasattr(va, "__len__"):
                if any(abs(x - y) > 1e-3 for x, y in zip(va, vb)):
                    return False
            elif abs(va - vb) > 1e-3:
                return False
    # Check image names linked to texture nodes
    imgs_a = sorted(n.image.name for n in a.node_tree.nodes if n.type == 'TEX_IMAGE' and n.image)
    imgs_b = sorted(n.image.name for n in b.node_tree.nodes if n.type == 'TEX_IMAGE' and n.image)
    return imgs_a == imgs_b


def resize_and_reencode_images(max_size):
    """Downscale embedded images exceeding max_size while keeping them packed."""
    resized = 0
    for img in bpy.data.images:
        if img.name == "Render Result" or img.size[0] == 0:
            continue
        w, h = img.size[0], img.size[1]
        if max(w, h) > max_size:
            scale = max_size / float(max(w, h))
            nw = max(1, int(round(w * scale)))
            nh = max(1, int(round(h * scale)))
            print(f"    Resize image {img.name!r}: {w}x{h} -> {nw}x{nh}")
            img.scale(nw, nh)
            img.pack()
            resized += 1
    return resized


def build_combo(plant_entry, planter_entry, max_tex, jpeg_quality, draco=False, tangents=False):
    combo_id = f"{plant_entry['id']}__{planter_entry['id']}"
    out_path = os.path.join(COMBOS_DIR, f"{combo_id}.glb")
    print(f"\n=== Building combo: {combo_id} ===")

    bpy.ops.wm.read_factory_settings(use_empty=True)

    # 1. Import planter
    planter_path = os.path.join(PUBLIC_DIR, planter_entry["modelUrl"].lstrip("/").replace("/", os.sep))
    before_planter = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=planter_path)
    planter_objs = [o for o in bpy.data.objects if o not in before_planter]
    anchor = next((o for o in planter_objs if o.name.startswith("plant_anchor")), None)
    if anchor is None:
        raise RuntimeError(f"Planter {planter_entry['id']} missing 'plant_anchor' node")
    bpy.context.view_layer.update()
    anchor_world = anchor.matrix_world.translation.copy()
    print(f"  Planter anchor (Blender Z-up): ({anchor_world.x:.4f}, {anchor_world.y:.4f}, {anchor_world.z:.4f})")

    # 2. Import plant
    plant_path = os.path.join(PUBLIC_DIR, plant_entry["modelUrl"].lstrip("/").replace("/", os.sep))
    before_plant = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=plant_path)
    plant_objs = [o for o in bpy.data.objects if o not in before_plant]
    plant_roots = [o for o in plant_objs if o.parent is None]
    for r in plant_roots:
        r.location = anchor_world
        # Preserve original scale and rotation strictly!
        assert all(abs(s - 1.0) < 1e-4 for s in r.scale), f"Unexpected plant scale: {r.scale}"

    bpy.context.view_layer.update()

    # 3. Verify planter base horizontal center and floor contact Z == 0
    planter_meshes = [o for o in planter_objs if o.type == 'MESH']
    ppts = [o.matrix_world @ v.co for o in planter_meshes for v in o.data.vertices]
    cx = (min(p.x for p in ppts) + max(p.x for p in ppts)) * 0.5
    cy = (min(p.y for p in ppts) + max(p.y for p in ppts)) * 0.5
    min_z = min(p.z for p in ppts)
    print(f"  Planter floor contact min_z={min_z:.5f}, center XY=({cx:.5f}, {cy:.5f})")
    # Shift entire assembly so planter bottom center sits strictly at (0, 0, 0)
    if abs(cx) > 1e-4 or abs(cy) > 1e-4 or abs(min_z) > 1e-4:
        offset = Vector((-cx, -cy, -min_z))
        for r in [o for o in bpy.data.objects if o.parent is None]:
            r.location += offset
        bpy.context.view_layer.update()
        print(f"  Re-centered assembly by {tuple(round(v, 5) for v in offset)}")

    # 4. Deduplicate images & materials
    n_img = deduplicate_images()
    n_mat = deduplicate_materials()
    print(f"  Deduplicated: {n_img} image(s), {n_mat} material(s)")

    # 5. Resize oversized textures to max_tex (1024x1024 for mobile delivery)
    n_res = resize_and_reencode_images(max_tex)
    print(f"  Resized textures: {n_res}")

    # 6. Export combined GLB (JPEG image format keeps opaque 1024x1024 textures compact & native AR safe!)
    os.makedirs(COMBOS_DIR, exist_ok=True)
    # Remove any temp Blender image/draco flags issues; select all mesh & empty objects
    bpy.ops.object.select_all(action='SELECT')
    kwargs = dict(
        filepath=out_path,
        export_format='GLB',
        use_selection=True,
        export_yup=True,
        export_apply=True,
        export_texcoords=True,
        export_normals=True,
        export_tangents=tangents,
        export_materials='EXPORT',
        export_image_format='JPEG',
        export_jpeg_quality=jpeg_quality,
        export_draco_mesh_compression_enable=draco,
    )
    if draco:
        kwargs["export_draco_mesh_compression_level"] = 6
    bpy.ops.export_scene.gltf(**kwargs)
    size_bytes = os.path.getsize(out_path)
    plant_meshes = [o for o in plant_objs if o.type == 'MESH']
    pl_pts = [o.matrix_world @ v.co for o in plant_meshes for v in o.data.vertices]
    pot_pts = [o.matrix_world @ v.co for o in planter_meshes for v in o.data.vertices]
    total_h = max(max(p.z for p in pl_pts), max(p.z for p in pot_pts)) - min(p.z for p in pot_pts)
    clear_bot = min(p.z for p in pl_pts) - min(p.z for p in pot_pts)
    print(f"  Assembly: total_H={total_h:.3f}m plant_min_z={min(p.z for p in pl_pts):.4f}m clear_bottom={clear_bot:.4f}m tangents={tangents} draco={draco}")
    print(f"  Exported: {out_path} ({size_bytes:,} bytes / {size_bytes/1024/1024:.3f} MB)")


def main():
    combos, max_tex, jpeg_quality, draco, tangents = parse_args()
    with open(CATALOG_PATH, "r", encoding="utf-8") as f:
        catalog = json.load(f)
    plants = {p["id"]: p for p in catalog["plants"]}
    planters = {p["id"]: p for p in catalog["planters"]}

    for spec in combos:
        plant_id, planter_id = spec.split(":", 1)
        if plant_id not in plants:
            raise KeyError(f"Unknown plant id: {plant_id}")
        if planter_id not in planters:
            raise KeyError(f"Unknown planter id: {planter_id}")
        plant_entry = plants[plant_id]
        planter_entry = planters[planter_id]
        if planter_id not in plant_entry.get("compatiblePlanterIds", []):
            raise ValueError(f"Incompatible combo: {plant_id} is not compatible with {planter_id}")
        build_combo(plant_entry, planter_entry, max_tex=max_tex, jpeg_quality=jpeg_quality, draco=draco, tangents=tangents)


if __name__ == "__main__":
    main()
