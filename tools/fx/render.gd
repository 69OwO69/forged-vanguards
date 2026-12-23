extends Node3D
# path, distance, lookY, pitch, frames, unused, colour
var fx; var n := 0; var frames := 60
func _ready():
	var a = OS.get_cmdline_user_args(); frames = int(a[4])
	var c = Camera3D.new(); c.fov = 35.0; add_child(c); var p = deg_to_rad(float(a[3])); var d = float(a[1]); var t = Vector3(0, float(a[2]), 0)
	c.position = t + Vector3(0, sin(p), cos(p)) * d; c.look_at(t); c.current = true
	var w = WorldEnvironment.new(); var e = Environment.new(); e.background_mode = Environment.BG_COLOR; e.background_color = Color.BLACK
	e.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR; e.ambient_light_color = Color.WHITE; e.ambient_light_energy = 0.35
	e.glow_enabled = true; e.glow_intensity = 0.8; e.glow_bloom = 0.03; e.tonemap_mode = Environment.TONE_MAPPER_FILMIC; w.environment = e; add_child(w)
	get_viewport().msaa_3d = Viewport.MSAA_4X
	fx = load("res://assets/BinbunVFX_Vol2/" + a[0]).instantiate(); add_child(fx)
	var P = {"r": [Color(1.0,0.1,0.02), Color(1.0,0.0,0.015), Color(0.10,0.05,0.05)], "b": [Color(0.06,0.42,1.0), Color(0.01,0.07,1.0), Color(0.05,0.07,0.13)]}[a[6]]
	fx.primary_color = P[0]; fx.secondary_color = P[1]; fx.light_color = P[0]
	if "tertiary_color" in fx: fx.tertiary_color = P[2]
	if "one_shot" in fx: fx.one_shot = true
	if fx.has_method("open"): fx.open()
	else: fx.play()
func _process(_d):
	n += 1
	if n > frames: get_tree().quit()
