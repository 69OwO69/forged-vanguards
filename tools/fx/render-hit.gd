extends Node3D
var fx; var n := 0; var len := 1.0
func _ready():
	var a = OS.get_cmdline_user_args()
	var c = Camera3D.new(); c.projection = Camera3D.PROJECTION_ORTHOGONAL; c.size = float(a[1]); c.position = Vector3(0,0,20); add_child(c); c.current = true
	var w = WorldEnvironment.new(); var e = Environment.new(); e.background_mode = Environment.BG_COLOR; e.background_color = Color.BLACK
	e.glow_enabled = true; e.glow_intensity = 0.8; e.glow_bloom = 0.05; e.tonemap_mode = Environment.TONE_MAPPER_FILMIC; w.environment = e; add_child(w)
	fx = load("res://assets/BinbunVFX_Vol2/StylizedHitFX/effects/" + a[0]).instantiate()
	if a.size() > 2:
		var P = {"r": [Color(1.0,0.15,0.07), Color(0.9,0.015,0.01)], "b": [Color(0.3,0.68,1.0), Color(0.02,0.12,0.95)]}[a[2]]
		fx.primary_color = P[0]; fx.secondary_color = P[1]; fx.light_color = P[1]
	fx.set("autoplay", false); fx.set("one_shot", true); add_child(fx)
	var an = fx.get_node("AnimationPlayer"); len = an.get_animation("main").length
	var s = []
	for k in fx.get_children(): s.append(k.name + ":" + k.get_class() + (" life %.2f n%d" % [k.lifetime, k.amount] if k is GPUParticles3D else ""))
	print("LEN ", len, " ", s)
func _process(_d):
	n += 1
	if n == 4: fx.play()
	if n > 4 + int((len + 0.45) * 60.0): get_tree().quit()
