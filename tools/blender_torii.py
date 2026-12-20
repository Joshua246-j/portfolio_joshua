"""Render a museum-grade 3D crimson-lacquer & obsidian Torii gate in Blender 5.3."""
import bpy
import math
import os

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = 'BLENDER_EEVEE'
scene.render.resolution_x = 1280
scene.render.resolution_y = 960
scene.render.resolution_percentage = 100
scene.render.film_transparent = True
scene.render.image_settings.file_format = 'PNG'
scene.render.image_settings.color_mode = 'RGBA'

def make_mat(name, color, roughness=0.42, metallic=0.06):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    if bsdf:
        bsdf.inputs["Base Color"].default_value = (*color, 1.0)
        bsdf.inputs["Roughness"].default_value = roughness
        bsdf.inputs["Metallic"].default_value = metallic
    return mat

mat_red = make_mat("CrimsonLacquer", (0.64, 0.035, 0.075), roughness=0.34, metallic=0.10)
mat_ink = make_mat("SumiObsidian", (0.035, 0.035, 0.04), roughness=0.62, metallic=0.15)

def smooth(obj):
    for p in obj.data.polygons:
        p.use_smooth = True

def add_cyl(name, loc, radius, depth, rot=(0, 0, 0), mat=mat_red, verts=48):
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=radius, depth=depth, location=loc, rotation=rot)
    obj = bpy.context.active_object
    obj.name = name
    obj.data.materials.append(mat)
    smooth(obj)
    return obj

def add_box(name, loc, scale, rot=(0, 0, 0), mat=mat_ink, bevel=0.025):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=loc, rotation=rot)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = scale
    bpy.ops.object.transform_apply(scale=True)
    mod = obj.modifiers.new("Bevel", 'BEVEL')
    mod.width = bevel
    mod.segments = 4
    obj.data.materials.append(mat)
    smooth(obj)
    return obj

slant = 0.045
# Centered bottom bases aligned precisely along pillar axes
for side, s in (("L", -1), ("R", 1)):
    x_mid = s * 1.56
    z_mid = 1.95
    rot_y = s * slant
    # Pillar
    add_cyl(f"Pillar_{side}", (x_mid, 0, z_mid), 0.165, 3.9, rot=(0, rot_y, 0), mat=mat_red)
    # Stone sleeve aligned along exact pillar axis (bottom offset)
    d = -1.52
    bx = x_mid + d * math.sin(rot_y)
    bz = z_mid + d * math.cos(rot_y)
    add_cyl(f"Base_{side}", (bx, 0, bz), 0.215, 0.88, rot=(0, rot_y, 0), mat=mat_ink)
    dp = -1.88
    px = x_mid + dp * math.sin(rot_y)
    pz = z_mid + dp * math.cos(rot_y)
    add_cyl(f"Pedestal_{side}", (px, 0, pz), 0.295, 0.22, rot=(0, 0, 0), mat=mat_ink)
    # Top collar ring (daiwa)
    dt = 1.63
    tx = x_mid + dt * math.sin(rot_y)
    tz = z_mid + dt * math.cos(rot_y)
    add_cyl(f"Daiwa_{side}", (tx, 0, tz), 0.225, 0.14, rot=(0, rot_y, 0), mat=mat_ink)

# Lower tie beam (nuki)
add_box("Nuki", (0, 0, 2.95), (4.55, 0.14, 0.23), mat=mat_red, bevel=0.02)
# Wedges (kusabi)
for s in (-1, 1):
    add_box(f"Kusabi_{s}", (s * 1.52, 0, 2.95), (0.50, 0.19, 0.11), mat=mat_ink, bevel=0.015)

# Curved shimaki & kasagi lintels
def add_curved_beam(name, length, z_base, height, depth, lift_amt, mat):
    verts, faces = [], []
    segs = 28
    for i in range(segs + 1):
        t = (i / segs) * 2.0 - 1.0
        x = t * (length / 2.0)
        lift = lift_amt * (abs(t) ** 2.4)
        z0 = z_base + lift
        z1 = z0 + height * (1.0 + 0.12 * abs(t))
        y0, y1 = -depth / 2, depth / 2
        verts.extend([(x, y0, z0), (x, y1, z0), (x, y1, z1), (x, y0, z1)])
    for i in range(segs):
        b = i * 4
        n = b + 4
        faces.extend([(b, b+1, n+1, n), (b+1, b+2, n+2, n+1), (b+2, b+3, n+3, n+2), (b+3, b, n, n+3)])
    faces.append((3, 2, 1, 0))
    e = segs * 4
    faces.append((e, e+1, e+2, e+3))
    mesh = bpy.data.meshes.new(name + "Mesh")
    mesh.from_pydata(verts, [], faces)
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.data.materials.append(mat)
    mod = obj.modifiers.new("Bevel", 'BEVEL')
    mod.width = 0.02
    mod.segments = 3
    smooth(obj)
    return obj

add_curved_beam("Shimaki", 4.95, 3.60, 0.19, 0.30, 0.24, mat_red)
add_curved_beam("Kasagi", 5.55, 3.79, 0.25, 0.44, 0.38, mat_ink)

# Center tablet (gakuzuka)
add_box("Gakuzuka", (0, 0, 3.30), (0.36, 0.15, 0.56), mat=mat_ink, bevel=0.02)
add_box("Gakuzuka_Inner", (0, -0.02, 3.30), (0.24, 0.15, 0.40), mat=mat_red, bevel=0.012)

# Atmospheric key + crisp crimson rim lighting
bpy.ops.object.light_add(type='AREA', location=(-5.0, -4.0, 5.8), rotation=(math.radians(52), 0, math.radians(-42)))
bpy.context.active_object.data.energy = 280
bpy.context.active_object.data.size = 4.0

bpy.ops.object.light_add(type='AREA', location=(4.8, 3.2, 4.6), rotation=(math.radians(122), 0, math.radians(144)))
rim = bpy.context.active_object
rim.data.energy = 380
rim.data.size = 4.0
rim.data.color = (1.0, 0.78, 0.72)

bpy.ops.object.light_add(type='SUN', location=(0, -5, 7), rotation=(math.radians(46), 0, math.radians(20)))
bpy.context.active_object.data.energy = 1.4

# Full framed camera with generous padding on all 4 sides
bpy.ops.object.camera_add(location=(2.8, -10.8, 1.95), rotation=(math.radians(90.5), 0, math.radians(14.5)))
cam = bpy.context.active_object
cam.data.lens = 50
scene.camera = cam

out_path = os.path.abspath("review/_blender_torii_v2.png")
scene.render.filepath = out_path
bpy.ops.render.render(write_still=True)
print("BLENDER V2 COMPLETE:", out_path)
