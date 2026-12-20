"""Render two hero-grade 3D assets in Blender 5.3:
1. Textured crimson-lacquer & weathered-stone Torii Gate (hero midground)
2. Sculpted Japanese stone Tōrō lantern with warm crimson-amber flame core (foreground/contact)
"""
import bpy
import math
import os


def reset_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.engine = 'BLENDER_EEVEE'
    scene.render.resolution_percentage = 100
    scene.render.film_transparent = True
    scene.render.image_settings.file_format = 'PNG'
    scene.render.image_settings.color_mode = 'RGBA'
    return scene


def smooth(obj):
    for p in obj.data.polygons:
        p.use_smooth = True


def make_pbr_mat(name, base_color, roughness=0.45, metallic=0.05, bump_scale=28.0, bump_strength=0.14, emission=None, emit_strength=0.0):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*base_color, 1.0)
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    if emission is not None:
        bsdf.inputs["Emission Color"].default_value = (*emission, 1.0)
        bsdf.inputs["Emission Strength"].default_value = emit_strength
    return mat


def add_cyl(name, loc, radius, depth, rot=(0, 0, 0), mat=None, verts=48, r_top=None):
    if r_top is not None:
        bpy.ops.mesh.primitive_cone_add(vertices=verts, radius1=radius, radius2=r_top, depth=depth, location=loc, rotation=rot)
    else:
        bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=radius, depth=depth, location=loc, rotation=rot)
    obj = bpy.context.active_object
    obj.name = name
    if mat:
        obj.data.materials.append(mat)
    smooth(obj)
    return obj


def add_box(name, loc, scale, rot=(0, 0, 0), mat=None, bevel=0.025):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=loc, rotation=rot)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = scale
    bpy.ops.object.transform_apply(scale=True)
    mod = obj.modifiers.new("Bevel", 'BEVEL')
    mod.width = bevel
    mod.segments = 4
    if mat:
        obj.data.materials.append(mat)
    smooth(obj)
    return obj


def render_torii():
    scene = reset_scene()
    scene.render.resolution_x = 1280
    scene.render.resolution_y = 960

    mat_red = make_pbr_mat("LacquerRed", (0.58, 0.028, 0.062), roughness=0.30, metallic=0.14, bump_scale=22.0, bump_strength=0.10)
    mat_ink = make_pbr_mat("WeatheredObsidian", (0.04, 0.042, 0.048), roughness=0.72, metallic=0.08, bump_scale=42.0, bump_strength=0.22)
    mat_gold = make_pbr_mat("MutedBronze", (0.52, 0.34, 0.14), roughness=0.38, metallic=0.78, bump_scale=30.0, bump_strength=0.06)

    slant = 0.048
    for side, s in (("L", -1), ("R", 1)):
        x_mid, z_mid, rot_y = s * 1.56, 1.95, s * slant
        add_cyl(f"Pillar_{side}", (x_mid, 0, z_mid), 0.165, 3.9, rot=(0, rot_y, 0), mat=mat_red)
        for d, rad, dep, m in (
            (-1.52, 0.215, 0.88, mat_ink),
            (-1.88, 0.30, 0.22, mat_ink),
            (1.63, 0.228, 0.15, mat_ink),
            (1.48, 0.185, 0.06, mat_gold),
        ):
            bx = x_mid + d * math.sin(rot_y)
            bz = z_mid + d * math.cos(rot_y)
            add_cyl(f"Part_{side}_{d}", (bx, 0, bz), rad, dep, rot=(0, rot_y if d != -1.88 else 0, 0), mat=m)

    add_box("Nuki", (0, 0, 2.95), (4.65, 0.14, 0.24), mat=mat_red, bevel=0.02)
    for s in (-1, 1):
        add_box(f"Kusabi_{s}", (s * 1.52, 0, 2.95), (0.52, 0.20, 0.11), mat=mat_ink, bevel=0.015)

    def add_curved_beam(name, length, z_base, height, depth, lift_amt, mat):
        verts, faces = [], []
        segs = 32
        for i in range(segs + 1):
            t = (i / segs) * 2.0 - 1.0
            x = t * (length / 2.0)
            lift = lift_amt * (abs(t) ** 2.35)
            z0 = z_base + lift
            z1 = z0 + height * (1.0 + 0.14 * abs(t))
            y0, y1 = -depth / 2, depth / 2
            verts.extend([(x, y0, z0), (x, y1, z0), (x, y1, z1), (x, y0, z1)])
        for i in range(segs):
            b, n = i * 4, i * 4 + 4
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

    add_curved_beam("Shimaki", 5.0, 3.60, 0.19, 0.30, 0.25, mat_red)
    add_curved_beam("Kasagi", 5.65, 3.79, 0.26, 0.45, 0.40, mat_ink)
    add_box("Gakuzuka", (0, 0, 3.30), (0.38, 0.15, 0.58), mat=mat_ink, bevel=0.02)
    add_box("Gakuzuka_Inner", (0, -0.02, 3.30), (0.25, 0.15, 0.42), mat=mat_red, bevel=0.012)
    add_box("Gakuzuka_Trim", (0, -0.028, 3.30), (0.14, 0.14, 0.24), mat=mat_gold, bevel=0.008)

    bpy.ops.object.light_add(type='AREA', location=(-5.2, -3.8, 5.5), rotation=(math.radians(52), 0, math.radians(-42)))
    bpy.context.active_object.data.energy = 310
    bpy.context.active_object.data.size = 4.2
    bpy.context.active_object.data.color = (1.0, 0.94, 0.88)

    bpy.ops.object.light_add(type='AREA', location=(4.8, 3.2, 4.6), rotation=(math.radians(122), 0, math.radians(144)))
    rim = bpy.context.active_object
    rim.data.energy = 420
    rim.data.size = 4.0
    rim.data.color = (1.0, 0.72, 0.65)

    bpy.ops.object.light_add(type='SUN', location=(0, -5, 7), rotation=(math.radians(46), 0, math.radians(20)))
    bpy.context.active_object.data.energy = 1.5

    bpy.ops.object.camera_add(location=(2.8, -10.8, 1.95), rotation=(math.radians(90.5), 0, math.radians(14.5)))
    cam = bpy.context.active_object
    cam.data.lens = 50
    scene.camera = cam

    out = os.path.abspath("review/_blender_torii_v3.png")
    scene.render.filepath = out
    bpy.ops.render.render(write_still=True)
    print("TORII V3 RENDERED:", out)


def render_toro_lantern():
    scene = reset_scene()
    scene.render.resolution_x = 900
    scene.render.resolution_y = 1200

    mat_granite = make_pbr_mat("Granite", (0.14, 0.14, 0.135), roughness=0.84, metallic=0.04, bump_scale=36.0, bump_strength=0.28)
    mat_dark = make_pbr_mat("CharcoalStone", (0.06, 0.06, 0.062), roughness=0.78, metallic=0.05, bump_scale=44.0, bump_strength=0.24)
    mat_ember = make_pbr_mat("CrimsonFlame", (0.95, 0.14, 0.22), roughness=0.2, emission=(1.0, 0.22, 0.18), emit_strength=9.5)

    # Hexagonal stone base (kiso)
    add_cyl("Kiso_Lower", (0, 0, 0.16), 0.78, 0.30, mat=mat_dark, verts=6, r_top=0.70)
    add_cyl("Kiso_Upper", (0, 0, 0.38), 0.56, 0.18, mat=mat_granite, verts=6, r_top=0.44)
    # Tapered central shaft (sao) + ring collars
    add_cyl("Sao", (0, 0, 1.12), 0.24, 1.32, mat=mat_granite, verts=24, r_top=0.21)
    add_cyl("Ring_Low", (0, 0, 0.65), 0.28, 0.09, mat=mat_dark, verts=24)
    add_cyl("Ring_High", (0, 0, 1.56), 0.27, 0.09, mat=mat_dark, verts=24)
    # Middle platform (chudai)
    add_cyl("Chudai_Base", (0, 0, 1.85), 0.32, 0.16, mat=mat_dark, verts=6, r_top=0.58)
    add_cyl("Chudai_Top", (0, 0, 2.00), 0.64, 0.16, mat=mat_granite, verts=6, r_top=0.66)

    # Firebox (hibukuro): 6 corner mullions framing glowing crimson-amber core
    for i in range(6):
        ang = i * (math.pi / 3.0)
        x, y = math.cos(ang) * 0.41, math.sin(ang) * 0.41
        add_box(f"Mullion_{i}", (x, y, 2.40), (0.09, 0.09, 0.66), rot=(0, 0, ang), mat=mat_granite, bevel=0.01)
    # Inner glowing ember sphere
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.22, location=(0, 0, 2.38))
    core = bpy.context.active_object
    core.data.materials.append(mat_ember)
    smooth(core)

    # Swept hexagonal roof (kasa)
    add_cyl("Kasa_Under", (0, 0, 2.86), 1.08, 0.20, mat=mat_dark, verts=6, r_top=0.92)
    add_cyl("Kasa_Slope", (0, 0, 3.16), 1.02, 0.48, mat=mat_granite, verts=6, r_top=0.24)
    # Finial jewel (hōju)
    add_cyl("Hoju_Base", (0, 0, 3.44), 0.26, 0.12, mat=mat_dark, verts=16, r_top=0.18)
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.17, location=(0, 0, 3.60))
    finial = bpy.context.active_object
    finial.scale = (0.85, 0.85, 1.25)
    finial.data.materials.append(mat_dark)
    smooth(finial)

    # Warm internal point light glowing through mullions
    bpy.ops.object.light_add(type='POINT', location=(0, 0, 2.40))
    flame = bpy.context.active_object
    flame.data.energy = 140
    flame.data.color = (1.0, 0.28, 0.24)
    flame.data.shadow_soft_size = 0.18

    bpy.ops.object.light_add(type='AREA', location=(-4.0, -3.5, 4.8), rotation=(math.radians(52), 0, math.radians(-42)))
    bpy.context.active_object.data.energy = 240
    bpy.context.active_object.data.size = 3.8

    bpy.ops.object.light_add(type='AREA', location=(3.6, 2.8, 3.8), rotation=(math.radians(118), 0, math.radians(140)))
    rim = bpy.context.active_object
    rim.data.energy = 290
    rim.data.size = 3.0
    rim.data.color = (1.0, 0.82, 0.78)

    bpy.ops.object.camera_add(location=(1.8, -7.8, 2.05), rotation=(math.radians(89.5), 0, math.radians(13.0)))
    cam = bpy.context.active_object
    cam.data.lens = 48
    scene.camera = cam

    out = os.path.abspath("review/_blender_toro.png")
    scene.render.filepath = out
    bpy.ops.render.render(write_still=True)
    print("TORO LANTERN RENDERED:", out)


if __name__ == "__main__":
    render_torii()
    render_toro_lantern()
