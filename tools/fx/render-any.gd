extends Node3D
# path, distance, lookY, pitch, yaw, frames, colour(r,g,b;r,g,b;r,g,b or -)
var fx; var n := 0; var frames := 60
func _ready():
	var a = OS.get_cmdline_user_args(); frames = int(a[5])
	var c = Camera3D.new(); c.fov = 35.0; add_child(c); var p = deg_to_rad(float(a[3])); var w0 = deg_to_rad(float(a[4])); var d = float(a[1]); var t = Vector3(0, float(a[2]), 0)
	c.position = t + Vector3(sin(w0) * cos(p), sin(p), cos(w0) * cos(p)) * d; c.look_at(t); c.current = true
	var w = WorldEnvironment.new(); var e = Environment.new(); e.background_mode = Environment.BG_COLOR; e.background_color = Color(0.03,0.035,0.05)
	e.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR; e.ambient_light_color = Color.WHITE; e.ambient_light_energy = 0.35
	e.glow_enabled = true; e.glow_intensity = 0.8; e.glow_bloom = 0.03; e.tonemap_mode = Environment.TONE_MAPPER_FILMIC; w.environment = e; add_child(w)
	get_viewport().msaa_3d = Viewport.MSAA_4X
	fx = load("res://assets/" + a[0]).instantiate(); add_child(fx)
	if a[6] != "-":
		var k = a[6].split(";"); var q = ["primary_color", "secondary_color", "tertiary_color"]
		for i in k.size():
			var v = k[i].split(","); if q[i] in fx: fx.set(q[i], Color(float(v[0]), float(v[1]), float(v[2])))
	for i in range(7, a.size()):
		var kv = a[i].split("="); fx.set(kv[0], float(kv[1]))
	if "one_shot" in fx: fx.one_shot = true
	if fx.has_method("open"): fx.open()
	elif fx.has_method("play"): fx.play()
	var ap = fx.get_node_or_null("AnimationPlayer")
	if ap: print("ANIMS ", Array(ap.get_animation_list()).map(func(z): return [z, ap.get_animation(z).length]))
func _process(_d):
	n += 1
	if "open_amount" in fx:
		fx.position.z = 2.0
		if n == 1: fx.beam_length = 4.0
		var t = float(n) / 30.0
		fx.open_amount = clamp(t / 0.45, 0.0, 1.0) if t < 1.5 else clamp(1.0 - (t - 1.5) / 0.3, 0.0, 1.0)
	if n > frames: get_tree().quit()
