extends Node3D
var fx; var n := 0; var an; var frames := 60
func _ready():
	var a = OS.get_cmdline_user_args() # path, distance, lookY, pitch, frames, warm
	frames = int(a[4]); var c = Camera3D.new(); c.fov = 35.0; add_child(c); var p = deg_to_rad(float(a[3])); var d = float(a[1]); var t = Vector3(0, float(a[2]), 0)
	c.position = t + Vector3(0, sin(p), cos(p)) * d; c.look_at(t); c.current = true
	var w = WorldEnvironment.new(); var e = Environment.new(); e.background_mode = Environment.BG_COLOR; e.background_color = Color(0.13,0.15,0.2) if a[5] == "1" else Color(0.03,0.035,0.05)
	e.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR; e.ambient_light_color = Color.WHITE; e.ambient_light_energy = 0.35
	e.glow_enabled = true; e.glow_intensity = 0.8; e.glow_bloom = 0.03; e.tonemap_mode = Environment.TONE_MAPPER_FILMIC; w.environment = e; add_child(w)
	var l = DirectionalLight3D.new(); l.rotation = Vector3(-0.9, 0.6, 0); l.light_energy = 0.7; add_child(l)
	fx = load("res://assets/BinbunVFX_Vol2/" + a[0]).instantiate(); add_child(fx); an = fx.get_node_or_null("AnimationPlayer")
	if an: print("ANIMS ", an.get_animation_list(), " len ", Array(an.get_animation_list()).map(func(q): return an.get_animation(q).length))
	if a[5] != "1": fx.set("one_shot", true)
	if fx.has_method("play"): fx.play()
	elif an and an.has_animation("main"): an.play("main")
func _process(_d):
	n += 1
	if n > frames: get_tree().quit()
