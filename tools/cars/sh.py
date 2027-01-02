def joaat(s):
    h=0
    for c in s.lower().encode():h=(h+c)&0xffffffff;h=(h+(h<<10))&0xffffffff;h^=h>>6
    h=(h+(h<<3))&0xffffffff;h^=h>>11;return(h+(h<<15))&0xffffffff
N='''vehicle_badges vehicle_basic vehicle_blurredrotor vehicle_blurredrotor_emissive vehicle_cloth vehicle_cloth2 vehicle_cutout vehicle_dash_emissive vehicle_dash_emissive_opaque vehicle_decal vehicle_decal2 vehicle_detail vehicle_detail2 vehicle_emissive_alpha vehicle_emissive_opaque vehicle_generic vehicle_interior vehicle_interior2 vehicle_licenseplate vehicle_lightsemissive vehicle_lightsemissive_siren vehicle_mesh vehicle_mesh2_enveff vehicle_mesh_enveff vehicle_nosplash vehicle_nowater vehicle_paint1 vehicle_paint1_enveff vehicle_paint2 vehicle_paint2_enveff vehicle_paint3 vehicle_paint3_enveff vehicle_paint3_lvr vehicle_paint4 vehicle_paint4_emissive vehicle_paint4_enveff vehicle_paint5_enveff vehicle_paint6 vehicle_paint6_enveff vehicle_paint7 vehicle_paint7_enveff vehicle_paint8 vehicle_paint9 vehicle_shuts vehicle_tire vehicle_tire_emissive vehicle_track vehicle_track2 vehicle_track_ammo vehicle_track_emissive vehicle_track_siren vehicle_vehglass vehicle_vehglass_inner vehicle_vehglass_crack normal_spec default emissive normal spec vehicle_apply_damage vehicle_decal3 cable glass_env glass'''.split()
MAP={}
for n in N:
    MAP[joaat(n)]=n;MAP[joaat(n+'.sps')]=n
def nm(s):
    return MAP.get(int(s[5:],16),s) if s and s.startswith('hash_') else s
