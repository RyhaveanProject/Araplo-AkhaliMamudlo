// Ortaq mühit vəziyyəti: saat, günəş, hava. Yazan: js/sun.js (saat, işıq) və js/weather.js (hava). Oxuyan: fizika, səs, dünya, HUD.
export const E={
 t:Date.now(),                       // oyun vaxtı, ms (UTC)
 sun:{alt:45,az:180,x:0,y:1,z:0},    // dərəcə; istiqamət vektoru (x şərq, y yuxarı, z cənub)
 night:0,                            // 0 gündüz .. 1 gecə (süni işıqlar üçün)
 temp:15,hum:50,cloud:0,             // °C, %, 0..1
 rain:0,snow:0,                      // mm/saat; su ekvivalenti mm/saat
 wet:0,puddle:0,snowCover:0,         // yolun vəziyyəti 0..1
 vis:20000,                          // görünüş məsafəsi, m
 wind:{x:0,z:0,speed:0,gust:0},      // küləyin getdiyi istiqamət, m/san
 src:'default'                       // 'live' | 'cache' | 'manual' | 'default'
};
