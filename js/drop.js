// The first screen of the version for phones: nothing but the name, and some liquid
// glass that bends the letters under it. It is a few drops that run into one another
// and come apart again. It wanders slowly over the name; taken hold of, it is pulled
// along, the small ones after the large one, and stays where it is put. Scrolled on, it
// turns into my picture: it flows to the place of it, the picture comes up inside, and at
// the end the picture of the page takes over. All of that hangs on the way scrolled, so
// it goes back the same way.
//
// One shader (WebGL 2), drawing only the glass and its shadow, everything else stays
// see-through. Without it there is the name.

// the name in Archivo (SIL Open Font License), as an outline: it is drawn on the page
// and seen again through the glass, and the two have to fit
export const NAME = { w: 1000, h: 415, d: 'M86.3 212.4Q59 212.4 39.7 204.7Q20.5 197.1 10.2 181Q0 164.9 0 139.7V135.5H47.8V141Q47.8 157.1 57.6 165.1Q67.3 173 84.6 173Q103.8 173 114.1 163.2Q124.5 153.5 124.5 132.7V10.7H174.1V130.4Q174.1 158.8 163.5 177Q152.9 195.2 133.4 203.8Q113.8 212.4 86.3 212.4ZM262 212.4Q248.2 212.4 236.3 210.3Q224.4 208.2 215.5 203.1Q206.6 198.1 201.6 189.4Q196.6 180.7 196.6 167.5Q196.6 149.1 206.6 138.7Q216.6 128.3 235 123.6Q253.3 118.9 278 117.6Q302.7 116.4 331.8 116.4V110.8Q331.8 101.4 327.2 95.8Q322.6 90.3 313.2 87.9Q303.8 85.5 289 85.5Q277.5 85.5 268.2 87.1Q258.9 88.7 253.4 92Q247.9 95.3 247.9 100.5V103.5H202.5Q202.2 102.3 202.1 101.3Q202 100.2 202 98.8Q202 85.3 212.1 75Q222.3 64.8 242.3 59.1Q262.3 53.4 292.1 53.4Q319.6 53.4 338.6 58.3Q357.5 63.3 367.3 74.4Q377 85.6 377 104.6V168.2Q377 173.5 379.2 176.4Q381.4 179.4 386.7 179.4H401.7V207.3Q398.3 208.7 390.2 210.6Q382 212.4 372.4 212.4Q359.1 212.4 351.4 209.3Q343.7 206.3 340.2 201Q336.7 195.7 335.3 189.3H333Q324.9 196.5 313.9 201.8Q302.8 207.1 289.7 209.7Q276.7 212.4 262 212.4ZM273.9 180.4Q282.1 180.4 292 178.6Q301.8 176.8 311 173.1Q320.2 169.5 326 164Q331.8 158.4 331.8 150.8V142.6Q301.1 142.6 281.1 144.9Q261.1 147.1 251.4 152.1Q241.7 157.1 241.7 165.9Q241.7 172 246.4 175.1Q251.1 178.2 258.6 179.3Q266.1 180.4 273.9 180.4ZM499.5 212.4Q469.6 212.4 448 203.6Q426.4 194.8 414.9 177.1Q403.4 159.4 403.4 132.8Q403.4 106.2 414.9 88.5Q426.4 70.9 448 62.1Q469.6 53.4 499.5 53.4Q518.3 53.4 534.8 57.3Q551.3 61.2 563.8 69.2Q576.3 77.2 583.3 89Q590.2 100.9 590.2 116.6H544.6Q544.6 106.9 538.5 100.2Q532.3 93.4 522.1 89.9Q511.9 86.4 499.5 86.4Q483.7 86.4 472.7 91.5Q461.6 96.6 455.9 106.3Q450.2 116 450.2 129.9V135.7Q450.2 149.3 456 159.1Q461.9 168.9 473.3 174.2Q484.7 179.4 501.2 179.4Q513.4 179.4 523.6 175.6Q533.8 171.8 540.1 164.9Q546.3 158 546.3 149H590.2Q590.2 165 583.2 177Q576.1 188.9 563.7 196.8Q551.4 204.6 534.9 208.5Q518.3 212.4 499.5 212.4ZM701.6 212.4Q671.9 212.4 650.3 203.5Q628.8 194.6 617.1 176.9Q605.5 159.2 605.5 132.8Q605.5 106.2 617.1 88.5Q628.8 70.9 650.3 62.1Q671.9 53.4 701.6 53.4Q731.2 53.4 752.8 62.1Q774.4 70.9 786 88.5Q797.6 106.2 797.6 132.8Q797.6 159.2 786 176.9Q774.4 194.6 752.8 203.5Q731.2 212.4 701.6 212.4ZM701.6 179.4Q717.3 179.4 728.3 174.2Q739.4 168.9 745.1 159.1Q750.9 149.3 750.9 135.7V129.9Q750.9 116 745.1 106.3Q739.4 96.6 728.3 91.5Q717.3 86.4 701.6 86.4Q685.8 86.4 674.8 91.5Q663.7 96.6 658 106.3Q652.2 116 652.2 129.9V135.7Q652.2 149.3 658 159.1Q663.7 168.9 674.8 174.2Q685.8 179.4 701.6 179.4ZM921.3 212.4Q903.2 212.4 887.8 206.3Q872.4 200.1 861.5 185.1H859.1L855.3 209H818.9V0H864.1V75.6H866.2Q872.6 68.1 881.6 63.2Q890.6 58.3 901.4 55.8Q912.1 53.4 923.3 53.4Q945.9 53.4 963.1 62Q980.3 70.6 990.2 88.2Q1000 105.8 1000 133Q1000 159.7 990.1 177.5Q980.1 195.2 962.4 203.8Q944.8 212.4 921.3 212.4ZM909 176.4Q923.3 176.4 933.4 171.6Q943.5 166.7 948.7 157.4Q953.9 148.1 953.9 135.2V130.6Q953.9 117.7 948.7 108.6Q943.5 99.4 933.6 94.4Q923.8 89.4 909.5 89.4Q898.6 89.4 890.1 92.3Q881.7 95.3 875.8 100.7Q869.9 106.1 866.8 114Q863.8 121.8 863.8 131.9V134.1Q863.8 147.3 869.1 156.8Q874.4 166.3 884.6 171.4Q894.8 176.4 909 176.4ZM27.1 412.5 0 264.4H31.9L42.1 337.7Q43.2 346 43.9 351.7Q44.5 357.5 44.9 361.3Q45.3 365 45.5 367.4H47Q47.2 365.7 47.6 362Q48.1 358.3 48.7 353.8Q49.4 349.3 50 345Q50.7 340.7 51.1 337.7L63.3 264.4H97.2L108 337.7Q108.6 341.9 109.3 347Q109.9 352 110.5 357.3Q111.1 362.5 111.6 367.4H113Q113.1 365.8 113.6 362.2Q114 358.6 114.6 354.3Q115.2 349.9 115.8 345.5Q116.5 341.1 116.9 337.7L128.5 264.4H158.1L129.9 412.5H95.5L83.5 338.4Q82.5 331.5 81.7 325.6Q80.9 319.8 80.4 315.4Q80 311.1 79.8 308.8H78.4Q78.2 311.3 77.4 316.8Q76.6 322.3 75.7 328.3Q74.8 334.2 74.1 338.5L61.6 412.5ZM198.3 415.1Q183.6 415.1 174.2 409.1Q164.8 403.1 160.3 390Q155.8 376.8 155.8 355.8Q155.8 334.1 160.6 321.1Q165.3 308 175 302.2Q184.6 296.3 199.1 296.3Q213.1 296.3 222.1 301.6Q231.2 306.9 235.5 319.4Q239.9 331.8 239.9 353.3V361.2H184.3Q184.3 372.3 185.6 379.5Q186.8 386.6 189.9 390.1Q193 393.5 198.6 393.5Q202 393.5 204.5 392.3Q207 391.1 208.7 388.6Q210.3 386.1 211.1 382Q212 378 212.1 372.4H239.6Q239.5 383.2 236.8 391.3Q234.2 399.4 229 404.6Q223.9 409.9 216.1 412.5Q208.4 415.1 198.3 415.1ZM184.3 345.5H211.4Q211.4 337.9 210.7 332.7Q210.1 327.4 208.7 324.1Q207.3 320.8 204.8 319.4Q202.4 317.9 198.7 317.9Q193.4 317.9 190.3 321Q187.2 324.1 185.9 330.1Q184.6 336.2 184.3 345.5ZM250.4 281.8V256.4H278V281.8ZM250.4 412.5V298.9H278V412.5ZM325.4 415.1Q314.9 415.1 307.6 412.7Q300.4 410.3 295.9 405.8Q291.5 401.3 289.5 395.2Q287.4 389.1 287.4 381.7Q287.4 380.7 287.5 379.2Q287.6 377.7 287.8 376.3H312.8Q312.7 377.8 312.7 378.8Q312.7 379.8 312.7 380.9Q312.7 385 314.1 388.1Q315.5 391.2 318.4 392.9Q321.3 394.6 325.4 394.6Q329.2 394.6 332 393.2Q334.7 391.9 336.2 389.1Q337.7 386.3 337.7 382.1Q337.7 376.9 334.7 373.9Q331.7 370.8 327 368.8Q322.3 366.8 316.8 364.7Q311.9 362.9 307 360.4Q302.1 358 298 354.2Q293.9 350.3 291.4 344.5Q289 338.6 289 329.9Q289 321.1 291.9 314.8Q294.8 308.5 300 304.4Q305.2 300.2 312 298.3Q318.9 296.3 326.6 296.3Q334.5 296.3 341.1 298.2Q347.6 300.1 352.3 303.8Q357.1 307.5 359.7 312.9Q362.2 318.3 362.2 325.4Q362.2 327 362.1 328.9Q362 330.8 361.9 332.2H337V328.1Q337 324.2 335.6 321.7Q334.3 319.3 331.8 318.1Q329.3 316.8 326 316.8Q323.5 316.8 321.4 317.6Q319.4 318.3 317.9 319.7Q316.5 321.1 315.7 323.1Q315 325 315 327.5Q315 331.9 317.7 334.6Q320.4 337.4 324.8 339.2Q329.2 341 334.3 342.9Q339.5 344.8 344.9 347.1Q350.3 349.5 354.9 353.1Q359.4 356.8 362.2 362.6Q365 368.4 365 377.4Q365 387.5 362.1 394.6Q359.1 401.7 353.8 406.3Q348.5 410.8 341.3 413Q334.1 415.1 325.4 415.1ZM407.9 415.1Q397.3 415.1 390.1 412.7Q382.8 410.3 378.4 405.8Q373.9 401.3 371.9 395.2Q369.9 389.1 369.9 381.7Q369.9 380.7 370 379.2Q370.1 377.7 370.3 376.3H395.3Q395.1 377.8 395.1 378.8Q395.1 379.8 395.1 380.9Q395.1 385 396.6 388.1Q398 391.2 400.8 392.9Q403.7 394.6 407.8 394.6Q411.7 394.6 414.4 393.2Q417.2 391.9 418.6 389.1Q420.1 386.3 420.1 382.1Q420.1 376.9 417.2 373.9Q414.2 370.8 409.4 368.8Q404.7 366.8 399.3 364.7Q394.4 362.9 389.4 360.4Q384.5 358 380.4 354.2Q376.4 350.3 373.9 344.5Q371.4 338.6 371.4 329.9Q371.4 321.1 374.3 314.8Q377.2 308.5 382.4 304.4Q387.6 300.2 394.5 298.3Q401.3 296.3 409.1 296.3Q417 296.3 423.5 298.2Q430 300.1 434.8 303.8Q439.5 307.5 442.1 312.9Q444.7 318.3 444.7 325.4Q444.7 327 444.6 328.9Q444.5 330.8 444.3 332.2H419.5V328.1Q419.5 324.2 418.1 321.7Q416.7 319.3 414.2 318.1Q411.8 316.8 408.4 316.8Q405.9 316.8 403.9 317.6Q401.8 318.3 400.4 319.7Q398.9 321.1 398.2 323.1Q397.4 325 397.4 327.5Q397.4 331.9 400.1 334.6Q402.8 337.4 407.2 339.2Q411.7 341 416.7 342.9Q421.9 344.8 427.3 347.1Q432.7 349.5 437.3 353.1Q441.9 356.8 444.7 362.6Q447.5 368.4 447.5 377.4Q447.5 387.5 444.5 394.6Q441.6 401.7 436.3 406.3Q431 410.8 423.7 413Q416.5 415.1 407.9 415.1ZM496 415.1Q481.3 415.1 471.9 409.1Q462.5 403.1 458 390Q453.5 376.8 453.5 355.8Q453.5 334.1 458.3 321.1Q463 308 472.7 302.2Q482.3 296.3 496.8 296.3Q510.8 296.3 519.8 301.6Q528.9 306.9 533.3 319.4Q537.6 331.8 537.6 353.3V361.2H482Q482 372.3 483.3 379.5Q484.5 386.6 487.6 390.1Q490.7 393.5 496.3 393.5Q499.7 393.5 502.2 392.3Q504.7 391.1 506.4 388.6Q508 386.1 508.9 382Q509.7 378 509.8 372.4H537.3Q537.2 383.2 534.5 391.3Q531.9 399.4 526.7 404.6Q521.6 409.9 513.8 412.5Q506.1 415.1 496 415.1ZM482 345.5H509.1Q509.1 337.9 508.4 332.7Q507.8 327.4 506.4 324.1Q505 320.8 502.5 319.4Q500.1 317.9 496.4 317.9Q491.1 317.9 488 321Q484.9 324.1 483.6 330.1Q482.3 336.2 482 345.5ZM548.1 412.5V298.9H571.8L573.6 313H574.6Q577.4 307.3 581.2 303.6Q585 299.9 590 298.1Q595 296.3 601 296.3Q610 296.3 615.7 299.8Q621.4 303.2 624.2 310.2Q626.9 317.2 626.9 327.9V412.5H599.2V335.2Q599.2 332.1 598.7 329.6Q598.2 327.1 597 325.4Q595.8 323.6 593.9 322.7Q592 321.7 589.3 321.7Q584.9 321.7 581.9 324.7Q578.8 327.6 577.3 333.1Q575.7 338.6 575.7 346.5V412.5ZM691.1 415.1Q681.3 415.1 675.3 410.4Q669.2 405.7 666 398.6H664.8L663 412.5H640.2V256.4H667.9V311.5H669.1Q671.1 306.9 674.3 303.4Q677.5 300 681.9 298.2Q686.4 296.3 692.3 296.3Q702.7 296.3 709.5 302.4Q716.2 308.6 719.5 321.5Q722.8 334.3 722.8 354.8Q722.8 375.6 719.5 389Q716.1 402.3 709.1 408.7Q702.1 415.1 691.1 415.1ZM681.2 390.9Q686.1 390.9 688.9 388Q691.8 385 693.1 378.8Q694.3 372.7 694.3 363.1V349.7Q694.3 339.8 693 333.7Q691.7 327.6 688.8 324.7Q686 321.8 681.3 321.8Q677.7 321.8 675.1 323.5Q672.5 325.3 670.9 328.7Q669.3 332.2 668.6 337.4Q667.8 342.7 667.8 349.9V362.9Q667.8 372.1 669.1 378.3Q670.3 384.5 673.3 387.7Q676.2 390.9 681.2 390.9ZM757.2 415.1Q751 415.1 745.9 413.3Q740.7 411.4 736.9 407.6Q733.2 403.8 731.2 397.8Q729.1 391.8 729.1 383.8Q729.1 374.4 732.3 367.1Q735.5 359.8 742 354.7Q748.4 349.7 758.6 347.1Q768.7 344.5 782.4 344.5V332.1Q782.4 327.9 781.3 324.9Q780.1 321.9 777.7 320.3Q775.2 318.6 771.3 318.6Q766.7 318.6 764.1 320.4Q761.5 322.2 760.5 325.2Q759.5 328.1 759.5 331.9V333.8H733.4Q733.1 332.9 733.1 332Q733.1 331.1 733.1 330.1Q733.1 318.7 738 311.2Q742.8 303.7 751.6 300Q760.5 296.3 772.5 296.3Q783.3 296.3 791.8 299.5Q800.3 302.8 805.2 310.5Q810.1 318.3 810.1 332V385.4Q810.1 388.8 811.6 390.6Q813.2 392.5 816.2 392.5H821.2V411.2Q817.8 412.8 813.4 413.9Q808.9 415 803.9 415Q798.5 415 794.5 413.1Q790.5 411.3 788.2 408.1Q785.8 404.8 785.1 400.6H784Q781.5 404.6 777.9 407.9Q774.3 411.2 769.2 413.1Q764.2 415.1 757.2 415.1ZM768 392.8Q771.2 392.8 773.8 391.2Q776.4 389.7 778.4 386.9Q780.3 384.2 781.4 380.3Q782.4 376.4 782.4 371.6V361Q772.8 361 767.4 363.4Q762 365.7 759.8 369.8Q757.6 373.9 757.6 379.3Q757.6 383.6 758.8 386.6Q760 389.7 762.3 391.2Q764.6 392.8 768 392.8ZM746.7 280.2V256.5H765.8V280.2ZM778.5 280.2V256.5H797.7V280.2ZM863.7 415.1Q849.3 415.1 840.2 408.7Q831 402.4 826.6 389.2Q822.2 376.1 822.2 355.8Q822.2 334.9 826.8 321.7Q831.5 308.6 840.7 302.4Q850 296.3 864 296.3Q874 296.3 881.4 298.9Q888.9 301.5 893.9 307Q898.8 312.6 901.3 321.5Q903.7 330.5 903.7 343.2H876.3Q876.3 334.2 875.2 328.9Q874.2 323.5 871.6 321.1Q869 318.8 864.1 318.8Q859.7 318.8 856.6 321.5Q853.6 324.2 852.2 330.5Q850.7 336.9 850.7 348.2V363.7Q850.7 372.2 851.9 378.8Q853 385.3 856 389Q859 392.6 864.2 392.6Q868.9 392.6 871.7 390.4Q874.5 388.2 875.8 382.8Q877 377.4 877 368.3H903.7Q903.7 379.6 901.3 388.3Q898.9 397 894 403Q889.1 409 881.5 412.1Q874 415.1 863.7 415.1ZM914.2 412.5V256.4H941.9V342L969.2 298.9H998.8L969.4 342.9L1000 412.5H969.7L950.9 368.9L941.9 381.6V412.5Z' };

export const CUT = 0.565;   // where in the outline its second line begins

const VERT = `#version 300 es
in vec2 p; void main() { gl_Position = vec4(p, 0., 1.); }`;
const FRAG = `#version 300 es
precision highp float;
uniform vec2 size; uniform float time, dark, unit; uniform vec4 at; uniform vec3 drops[6]; uniform vec2 pull[6]; uniform sampler2D word, small; uniform vec4 line; uniform float lineInk, wordInk, turn, show, corner; uniform vec4 place, shot, second; uniform float cut; uniform sampler2D photo;
out vec4 color;
// what makes it wobble, -.5 to .5: waves from all sides. (No noise out of squares:
// their borders wander through the glass as fine lines, the light shows every crease)
float wave(vec2 p) { return (sin(dot(p, vec2(2.3, 1.1)) + time * .9) + sin(dot(p, vec2(-1.4, 2.5)) - time * .7 + 1.7) + sin(dot(p, vec2(3.1, -1.9)) + time * .6 + 4.2) + sin(dot(p, vec2(.8, 3.4)) + time * .8 + 2.6)) * .125; }
// how far it is to the edge of the liquid (less than nothing: inside). The drops run
// into one another without a crease anywhere, neither where two meet nor in the middle
// of one: the light would show it as a line through the glass
float liquid(vec2 p) {
  p /= unit;
  float e[6], m = 9., sum = 0.;
  for (int i = 0; i < 6; i++) {
    float r = drops[i].z / unit, c = abs(r) * .22; vec2 v = p - drops[i].xy / unit;
    // (fast ones are long and thin)
    float a = length(pull[i]); if (a > .001) { vec2 n = pull[i] / a; float w = dot(v, n); v = (v - n * w) * (1. + a * .45) + n * w / (1. + a); }
    e[i] = sqrt(dot(v, v) + c * c + 1e-6) - sqrt(r * r + c * c) * sign(r); m = min(m, e[i]);
  }
  for (int i = 0; i < 6; i++) sum += exp((m - e[i]) / .034);
  return (m - .034 * log(sum) + wave(p * 5.5) * .026) * unit;
}
// on the way to the picture: its frame, very round at first (so that no crease of it is
// seen in the glass), at the end as round as on the page
float shape(vec2 p) {
  float d = liquid(p); if (turn <= 0.) return d;
  vec2 h = place.zw * .5; float r = mix(min(h.x, h.y), corner, turn * turn * turn);
  vec2 c = abs(p - place.xy - h) - h + r;
  return mix(d, length(max(c, 0.)) + min(max(c.x, c.y), 0.) - r, turn);
}
void main() {
  // (everything in widths of the screen, y downwards)
  vec2 p = vec2(gl_FragCoord.x, size.y - gl_FragCoord.y) / size.x; float one = 1.2 / size.x, e = .004;
  float d = shape(p);
  vec2 g = vec2(shape(p + vec2(e, 0.)) - shape(p - vec2(e, 0.)), shape(p + vec2(0., e)) - shape(p - vec2(0., e))) / (2. * e);
  // a round back: steep at the edge, flat in the middle
  float s = 1. - clamp(-d / (.115 * unit), 0., 1.), flatter = 1. - turn * turn, steep = s * s * (1.6 - .6 * s) * flatter;
  vec3 n = vec3(g * steep, sqrt(max(.02, 1. - steep * steep)));
  // the name, seen through it
  vec2 q = (p - g * steep * .062 * unit - at.xy) / at.zw;
  float ink = texture(word, vec2(q.x, q.y * cut)).r * step(abs(q.x - .5), .5) * step(abs(q.y - .5), .5);
  // (on a large screen its second line lies elsewhere)
  if (cut < 1.) { vec2 w = (p - g * steep * .062 * unit - second.xy) / second.zw; ink = max(ink, texture(word, vec2(w.x, mix(cut, 1., w.y))).r * step(abs(w.x - .5), .5) * step(abs(w.y - .5), .5)); }
  ink *= wordInk;
  // and the line above it
  vec2 u = (p - g * steep * .062 * unit - line.xy) / line.zw;
  ink = max(ink, texture(small, clamp(u, 0., 1.)).r * step(abs(u.x - .5), .5) * step(abs(u.y - .5), .5) * lineInk);
  float over = dot(n, normalize(vec3(-.45, -.75, .5))), under = dot(n, normalize(vec3(.4, .8, .35)));
  float shine = smoothstep(.93, .985, over), glow = smoothstep(.55, 1., under), rim = pow(s, 7.);
  float day = mix(.925 - s * s * .10, .075, ink);
  day = mix(day, .30, rim * .5); day = mix(day, 1., clamp(shine + glow * .5, 0., 1.));
  float night = mix(.115 + s * s * .06, .95, ink);
  night = mix(night, .62, rim * .55); night = mix(night, 1., clamp(shine * .95 + glow * .28, 0., 1.));
  float a = smoothstep(one, -one, d);
  // its shadow on the paper, only outside
  float shade = smoothstep(.09, -.05, shape(p - vec2(.012, .034) * unit) / unit) * mix(.17, .5, dark) * (1. - a) * pow(1. - turn, 4.);
  vec3 seen = vec3(mix(day, night, dark));
  // (my picture is never bent, nor does anything shine on it: to it the drop is only a mask)
  if (show > 0.) seen = mix(seen, texture(photo, clamp((p - shot.xy) / shot.zw, 0., 1.)).rgb, show);
  color = vec4(seen * a, a + shade);
}`;
// [radius, how eagerly it follows, its own way round the others: how far, how fast, where it starts]
const DROPS = [[0.115, 34, 0.02, 0.5, 0], [0.07, 21, 0.13, 0.62, 1.9], [0.055, 15, 0.17, -0.47, 4.1], [0.038, 11, 0.21, 0.71, 3.1], [0.026, 8, 0.24, -0.58, 0.6], [0.018, 6, 0.27, 0.83, 5.2]];

// (where: on a large screen, gives the places of the two lines of the name; picture: the frame of it on the page; before: called ahead of every frame, so that glass
// and page are never apart)
export function makeDrop(stage, canvas, name, role, picture, { reduced, isDark, seen, before, where = null }) {
  let gl = null, set = null, W = 1, H = 1, unit = 1, running = false, started = false, last = 0, time = 0, grown = 0, up = 0, finger = null, tilt = { x: 0, y: 0 }, box = [0, 0, 1, 1], sized = '', lineBox = [0, 0, 1, 1], lineUp = 0, lineInk = 1, wordInk = 1, lineTex = null, written = '', home = null, down = null, turn = 0, show = 0, drift = 0, zoom = 1, ready = false, frameBox = [0, 0, 1, 1], shotBox = [0, 0, 1, 1], round = 0;
  const img = picture.querySelector('img'), large = !!where;
  const all = DROPS.map(([r, k, far, fast, from]) => ({ r, k, far, fast, from, x: 0.5, y: 1, vx: 0, vy: 0 })), data = new Float32Array(18), pull = new Float32Array(12);
  // (in steps, with room for the browser between them; the program is made beside the page
  // where the browser can do that, and only then asked for, or everything would wait for it)
  const step = (ms = 0) => new Promise((r) => setTimeout(r, ms));
  async function setup() {
    set = null;
    const beside = gl.getExtension('KHR_parallel_shader_compile'), program = gl.createProgram();
    for (const [kind, text] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) { const s = gl.createShader(kind); gl.shaderSource(s, text); gl.compileShader(s); gl.attachShader(program, s); }
    gl.linkProgram(program);
    await step();
    for (let i = 0; beside && i < 150 && !gl.isContextLost() && !gl.getProgramParameter(program, beside.COMPLETION_STATUS_KHR); i++) await step(16);
    if (gl.isContextLost() || !gl.getProgramParameter(program, gl.LINK_STATUS)) return;
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const p = gl.getAttribLocation(program, 'p');
    gl.enableVertexAttribArray(p); gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
    const c = document.createElement('canvas'), x = c.getContext('2d');
    c.width = large ? 4096 : 2048; c.height = c.width * 0.415;
    x.fillStyle = '#000'; x.fillRect(0, 0, c.width, c.height); x.fillStyle = '#fff';
    x.setTransform(c.width / NAME.w, 0, 0, c.height / NAME.h, 0, 0); x.fill(new Path2D(NAME.d));
    await step();
    if (gl.isContextLost()) return;
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    for (const e of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, e, gl.CLAMP_TO_EDGE);
    await step();
    if (gl.isContextLost()) return;
    const names = Object.fromEntries(['size', 'time', 'dark', 'unit', 'at', 'drops', 'pull', 'word', 'small', 'line', 'lineInk', 'wordInk', 'turn', 'show', 'corner', 'place', 'shot', 'photo', 'second', 'cut'].map((n) => [n, gl.getUniformLocation(program, n)]));
    gl.uniform1i(names.word, 0); gl.uniform1i(names.small, 1); gl.uniform1i(names.photo, 2);
    set = names; lineTex = gl.createTexture(); written = ''; ready = false;
    await step();
    load();
  }
  // my picture, as soon as it is there
  function load() {
    if (!set || ready || !img.complete || !img.naturalWidth) return;
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    for (const e of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, e, gl.CLAMP_TO_EDGE);
    gl.activeTexture(gl.TEXTURE0); ready = true;
  }
  function size() {
    W = stage.clientWidth; H = stage.clientHeight;
    unit = large ? Math.min(1, Math.max(0.34, H / W)) : Math.min(1, Math.max(0.3, H / W / 1.7));
    box = [name.offsetLeft / W, name.offsetTop / W, name.offsetWidth / W, name.offsetHeight / W];
    // (the picture lies in its frame as phone.css has it: filling it, at 50% 30%)
    const w = picture.offsetWidth, h = picture.offsetHeight, fill = Math.max(w / (img.naturalWidth || 1), h / (img.naturalHeight || 1)), iw = (img.naturalWidth || 1) * fill, ih = (img.naturalHeight || 1) * fill;
    frameBox = [(picture.offsetParent.offsetLeft + picture.offsetLeft) / W, (picture.offsetParent.offsetTop + picture.offsetTop) / W, w / W, h / W];
    shotBox = [(w - iw) * 0.5 / W, (h - ih) * 0.3 / W, iw / W, ih / W];
    round = parseFloat(getComputedStyle(picture).borderTopLeftRadius) / W || 0;
    // (a very large screen gets no more points than can be drawn sixty times a second)
    const k = Math.min(2, devicePixelRatio || 1, large ? Math.sqrt(5e6 / (W * H)) : 9), is = [W, H, k].join();
    if (is === sized) return;
    sized = is; canvas.width = Math.round(W * k); canvas.height = Math.round(H * k);
  }
  // the line at the top as a picture, every letter where the page has it
  function write() {
    if (!set) return;
    const is = [role.textContent, W, H, role.offsetTop].join();
    if (is === written) return;
    written = is;
    const k = Math.min(3, devicePixelRatio || 1), c = document.createElement('canvas'), x = c.getContext('2d'), all = role.getBoundingClientRect(), css = getComputedStyle(role);
    lineBox = [role.offsetLeft / W, role.offsetTop / W, role.offsetWidth / W, role.offsetHeight / W];
    c.width = Math.max(1, Math.round(role.offsetWidth * k)); c.height = Math.max(1, Math.round(role.offsetHeight * k));
    x.fillStyle = '#000'; x.fillRect(0, 0, c.width, c.height); x.fillStyle = '#fff'; x.scale(k, k);
    x.font = `${css.fontWeight} ${css.fontSize} ${css.fontFamily}`;
    const high = x.measureText('U').fontBoundingBoxAscent || parseFloat(css.fontSize) * 0.88, range = document.createRange();
    for (const p of role.children) for (const node of p.childNodes) for (let i = 0; i < node.length; i++) { range.setStart(node, i); range.setEnd(node, i + 1); const q = range.getBoundingClientRect(); x.fillText(node.data[i], q.left - all.left, q.top - all.top + high); }
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, lineTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
    for (const e of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, e, gl.CLAMP_TO_EDGE);
    for (const e of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, e, gl.LINEAR);
    gl.activeTexture(gl.TEXTURE0);
  }
  // where a drop wants to be: round the finger, or round a point wandering over the name
  function goal(b) {
    const f = finger, a = b.from + time * b.fast, far = b.far * unit * (f ? 0.45 : 1);
    // (put down by a finger: there it stays, only breathing a little)
    const h = f || (home && { x: home.x + 0.018 * Math.sin(time * 0.5), y: Math.min(home.y, H / W - 0.1) + 0.014 * Math.sin(time * 0.63) });
    const x = h ? h.x : 0.5 + 0.3 * Math.sin(time * 0.31 + 1.1) + tilt.x, y = h ? h.y : box[1] + box[3] * (0.5 + (large ? 0.24 : 1.05) * Math.sin(time * 0.37 + 0.75)) + tilt.y;
    return [x + Math.cos(a) * far, y + Math.sin(a) * far * 0.8];
  }
  function draw() {
    if (!set || gl.isContextLost()) return;
    gl.viewport(0, 0, canvas.width, canvas.height);
    // (it is the picture now, and that is on the page)
    if (turn >= 1) { gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); return; }
    const [fx, , fw, fh] = frameBox, fy = frameBox[1] + drift / W, cx = fx + fw / 2, cy = fy + fh / 2, stay = 1 - turn;
    all.forEach((b, i) => { data[i * 3] = b.x + (cx - b.x) * turn; data[i * 3 + 1] = b.y + (cy - b.y) * turn; data[i * 3 + 2] = b.r * unit * grown - (1 - grown) * 0.12; const v = Math.hypot(b.vx, b.vy) || 1, a = 0.75 * Math.tanh(v * 0.3) / v; pull[i * 2] = b.vx * a * stay; pull[i * 2 + 1] = b.vy * a * stay; });
    // (the picture comes up small in the drop, and grows with it into its frame)
    const small = 0.5 + 0.5 * turn, z = small * zoom, px = 0.5 * fw, py = 0.35 * fh, mx = data[0] - cx, my = data[1] - cy;
    gl.uniform4f(set.shot, fx + px + (shotBox[0] - px) * z + mx, fy + py + (shotBox[1] - py) * z + my, shotBox[2] * z, shotBox[3] * z);
    // (its frame comes along with the drop: the two always lie one over the other)
    gl.uniform4f(set.place, fx + mx, fy + my, fw, fh); gl.uniform1f(set.corner, round); gl.uniform1f(set.turn, turn); gl.uniform1f(set.show, show);
    gl.uniform2f(set.size, canvas.width, canvas.height);
    gl.uniform1f(set.time, time); gl.uniform1f(set.dark, isDark() ? 1 : 0); gl.uniform1f(set.unit, unit);
    if (where) { const n = where(); gl.uniform4f(set.at, ...n.first.map((v) => v / W)); gl.uniform4f(set.second, ...n.second.map((v) => v / W)); } else gl.uniform4f(set.at, box[0], box[1] + up / W, box[2], box[3]);
    gl.uniform1f(set.cut, where ? CUT : 1);
    gl.uniform3fv(set.drops, data); gl.uniform2fv(set.pull, pull);
    gl.uniform4f(set.line, lineBox[0], lineBox[1] + lineUp / W, lineBox[2], lineBox[3]); gl.uniform1f(set.lineInk, lineInk); gl.uniform1f(set.wordInk, wordInk);
    // (only where there is glass, its shadow or the picture: the rest is empty anyway)
    let x0 = 9, y0 = 9, x1 = -9, y1 = -9;
    const add = (x, y, r) => { x0 = Math.min(x0, x - r); x1 = Math.max(x1, x + r); y0 = Math.min(y0, y - r); y1 = Math.max(y1, y + r); };
    for (let i = 0; i < all.length; i++) add(data[i * 3], data[i * 3 + 1], Math.max(0, data[i * 3 + 2]) * 1.8 + 0.26 * unit);
    if (turn > 0) { add(fx + mx, fy + my, 0.16 * unit); add(fx + mx + fw, fy + my + fh, 0.16 * unit); }
    const px1 = canvas.width, clip = (v, most) => Math.max(0, Math.min(most, Math.round(v * px1))), l = clip(x0, canvas.width), r = clip(x1, canvas.width), o = clip(y0, canvas.height), u = clip(y1, canvas.height);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.SCISSOR_TEST); gl.scissor(l, canvas.height - u, Math.max(0, r - l), Math.max(0, u - o));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.disable(gl.SCISSOR_TEST);
  }
  function frame(now) {
    if (!running) return;
    if (!seen()) { running = false; return; }
    before();
    const dt = Math.min(0.033, Math.max(0.001, (now - last) / 1000));
    last = now; time += dt;
    grown += (1 - grown) * (1 - Math.exp(-dt * 2.2));
    for (const b of all) {
      const [x, y] = goal(b), k = b.k * (finger ? 2.4 : 0.5), c = (finger ? 1.35 : 0.95) * Math.sqrt(k);
      b.vx += ((x - b.x) * k - b.vx * c) * dt; b.vy += ((y - b.y) * k - b.vy * c) * dt;
      b.x += b.vx * dt; b.y += b.vy * dt;
    }
    draw();
    if (turn >= 1) { running = false; return; }
    requestAnimationFrame(frame);
  }
  function wake() {
    if (!started || !set) return;
    if (reduced) { draw(); return; }
    if (running || turn >= 1 || !seen()) return;
    running = true; last = performance.now();
    requestAnimationFrame(frame);
  }
  // (after the page itself stands: the first of these steps alone is as long as all the rest)
  const made = step().then(() => {
    gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false });
    return gl && step().then(setup).then(() => step()).then(() => { if (set) size(); canvas.hidden = !set; });
  }).catch(() => { set = null; });
  img.addEventListener('load', () => { load(); size(); wake(); });
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); running = false; });
  canvas.addEventListener('webglcontextrestored', () => { setup().then(() => { if (started) { size(); write(); draw(); wake(); } }); });
  canvas.hidden = true;
  if (!reduced) {
    // (only who touches the glass has it, and then not the page; there is room round it, for
    // a finger is thicker than one thinks)
    const near = (t) => !!set && turn < 0.05 && all.some((b) => Math.hypot(b.x * W - t.clientX, b.y * W - t.clientY) < Math.max(46, b.r * unit * W + 32));
    stage.addEventListener('touchstart', (e) => { if (e.touches.length === 1 && e.cancelable && seen() && near(e.touches[0])) e.preventDefault(); }, { passive: false });
    stage.addEventListener('touchmove', (e) => { if (down && e.touches.length === 1 && e.cancelable) e.preventDefault(); }, { passive: false });
    // (a mouse is shown that it can be taken)
    if (large) stage.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') stage.style.cursor = down ? 'grabbing' : near(e) ? 'grab' : ''; }, { passive: true });
    // (held where it was touched: it does not jump under the finger)
    const place = (e) => ({ x: e.clientX / W + down.x, y: e.clientY / W + down.y });
    stage.addEventListener('pointerdown', (e) => { if (!e.isPrimary || !seen() || e.button || !near(e)) return; if (large && e.pointerType === 'mouse') { e.preventDefault(); stage.style.cursor = 'grabbing'; } down = { id: e.pointerId, x: all[0].x - e.clientX / W, y: all[0].y - e.clientY / W }; finger = place(e); wake(); });
    addEventListener('pointermove', (e) => { if (down && e.pointerId === down.id) finger = place(e); }, { passive: true });
    const letGo = (e) => {
      if (!down || e.pointerId !== down.id) return;
      home = { x: Math.max(0.08, Math.min(0.92, finger.x)), y: Math.max(0.08, finger.y) };
      down = finger = null;
      if (large) stage.style.cursor = '';
    };
    addEventListener('pointerup', letGo); addEventListener('pointercancel', letGo);
    // (only where the phone tells it without being asked: it runs to the lower side)
    addEventListener('deviceorientation', (e) => { if (e.gamma !== null && innerWidth < innerHeight) tilt = { x: Math.max(-0.25, Math.min(0.25, e.gamma / 110)), y: Math.max(-0.2, Math.min(0.2, ((e.beta || 45) - 45) / 160)) }; });
  }
  return {
    wake,
    // (when the glass can be drawn, or it is known that it cannot)
    made,
    // (whether it can turn into the picture; if not, that is simply there)
    turns: () => !!set && ready && started && !reduced && !gl.isContextLost(),
    paint() { if (started) draw(); },
    start() {
      load(); size(); write(); started = true;
      for (const b of all) [b.x, b.y] = goal(b);
      if (reduced) grown = 1;
      draw(); wake();
    },
    // (y: how far the name has gone up; fast: the page's speed; lineY, ink: the line at the
    // top; name: how much of the name is left; to: how far it is the picture, and how much
    // of that is seen; at: where the frame is and
    // how much larger the picture in it)
    scroll(y, fast, lineY, ink, name, to, at) {
      if (y === up && lineY === lineUp && at[0] === drift) return;
      up = y; lineUp = lineY; lineInk = ink; wordInk = name; [turn, show] = to; [drift, zoom] = at;
      if (turn > 0.05) down = finger = null;
      if (reduced) { if (started) { for (const b of all) { [b.x, b.y] = goal(b); b.y += up / W; } grown = name; draw(); } return; }
      // (a jolt goes through it, to both sides and downwards)
      const f = Math.min(50, Math.abs(fast));
      if (turn < 0.05) all.forEach((b, i) => { b.vx += (i % 2 ? 1 : -1) * f * 0.0022 * (0.5 + i * 0.25); b.vy += f * 0.0035; });
      if (running) return;
      if (started) draw();
      wake();
    },
    resize() { if (!started) return; size(); write(); if (reduced) for (const b of all) [b.x, b.y] = goal(b); draw(); },
  };
}
