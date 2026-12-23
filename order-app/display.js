/*
 * Phần chỉ để HIỂN THỊ trong app: tên tiếng Séc chuẩn (đối chiếu với nhãn chai), nhóm, màu.
 * KHÔNG ảnh hưởng tới nội dung đơn gửi đi: đơn luôn dùng tên trong catalog.js.
 * Tên lấy theo chữ in trên nhãn. Trong labels, phần sau dấu | là dòng phụ chữ nhỏ.
 * labels/colors theo đúng thứ tự variants của catalog.js; ảnh: img/<id>-<thứ tự>.webp
 */
window.GROUPS = [
  { id: 'tam', name: 'Tắm, xà phòng' },
  { id: 'toc', name: 'Tóc' },
  { id: 'kem', name: 'Kem, móng' },
  { id: 'giat', name: 'Giặt, lau dọn' }
];
window.DISPLAY = {
  1: {
    group: 'kem', name: 'Pleťový a tělový krém', size: '250 ml',
    labels: ['Aloe vera', 'Mandlový', 'Heřmánek'],
    colors: ['#67cdc6', '#dc3917', '#fb671c']
  },
  2: {
    group: 'kem', name: 'Krém na ruce', size: '100 ml',
    labels: ['Aloe vera', 'Ibiškový', 'Měsíčkový'],
    colors: ['#2a8c6a', '#e185b8', '#e0711f']
  },
  3: {
    group: 'tam', name: 'Sůl do koupele', size: '600 g',
    labels: ['Levandule', 'Oceán', 'Mandarinka', 'Jehličí', 'Rozmarýn', 'Eukalyptus', 'Čajová růže', 'Skořice'],
    colors: ['#4a4778', '#1b9cb3', '#c29071', '#328c3f', '#873b4b', '#248779', '#eab234', '#ca6b3a']
  },
  4: {
    group: 'giat', name: 'Trim prací prášek', size: '',
    labels: ['2 kg', '4,5 kg', '9 kg'],
    colors: ['#2b62d9', '#2b62d9', '#2b62d9']
  },
  5: {
    group: 'tam', name: 'Pěnivá olejová lázeň', size: '1,5 l',
    labels: ['Bylinný elixír', 'Kouzlo lesa', 'Vodní svět', 'Vanilkové nebe', 'Květinová romance', 'Mořská terapie'],
    colors: ['#72227e', '#018135', '#03947f', '#b9890d', '#a31309', '#0484b9']
  },
  6: {
    group: 'tam', name: 'Krémová koupel', size: '1,5 l',
    labels: ['Minerály z Mrtvého moře', 'Bylinná|pro jemnou pokožku'],
    colors: ['#169cbe', '#d5e2f0']
  },
  7: {
    group: 'tam', name: 'Jemné tekuté mýdlo', size: '1,5 l',
    labels: ['Frézie', 'Grep a čaj', 'Venice', 'Aloe vera', 'Discovery'],
    colors: ['#de5013', '#6ead20', '#c41f16', '#1b9584', '#0e82ae']
  },
  8: {
    group: 'tam', name: 'Devoré glycerinové tekuté mýdlo', size: '1,5 l',
    labels: ['Luxe', 'Broskev', 'Atractive', 'Vanilka'],
    colors: ['#e1e4e8', '#cf2910', '#1072ba', '#d9bd22']
  },
  9: {
    group: 'giat', name: 'Power Trim Jet', size: '500 ml',
    labels: ['Okna, zrcadla', 'Kuchyně', 'Rez, vodní kámen', 'WC, koupelna'],
    colors: ['#12a3cb', '#72cebb', '#d5db56', '#e9a377']
  },
  10: {
    group: 'tam', name: 'Tekuté mýdlo', size: '500 ml',
    labels: ['Frézie|jemné tekuté mýdlo', 'Grep a čaj|jemné tekuté mýdlo', 'Levandule|tekuté mýdlo Relax', 'Discovery|jemné tekuté mýdlo', 'Aloe vera|jemné tekuté mýdlo', 'Atractive|Devoré glycerinové tekuté mýdlo', 'Luxe|Devoré glycerinové tekuté mýdlo', 'Broskev|Devoré glycerinové tekuté mýdlo'],
    colors: ['#e0671f', '#8bba1f', '#5b3a8f', '#1c9bbd', '#3aa8ab', '#0c8fd8', '#e1e4e8', '#e13015']
  },
  11: {
    group: 'tam', name: 'Devoré glycerinové tekuté mýdlo', size: '1 l',
    labels: ['Atractive', 'Broskev', 'Luxe'],
    colors: ['#1ea6e3', '#b44940', '#e1e4e8']
  },
  12: {
    group: 'toc', name: 'Šampon na vlasy', size: '1 l',
    labels: ['7 bylin|na mastné vlasy', 'Kopřiva|proti lupům', 'Bříza|na normální vlasy'],
    colors: ['#2de970', '#1ccb7e', '#09b56a']
  },
  13: {
    group: 'tam', name: 'Krémová koupel', size: '1 l',
    labels: ['Levandule|relaxační', 'Bylinná|pro uklidnění pleti', 'Minerály z Mrtvého moře', 'Bylinná|pro jemnou pokožku', 'Svěží vůně medu z květů lípy'],
    colors: ['#6d3f78', '#696eaf', '#129cbf', '#c96b9e', '#cf984f']
  },
  14: {
    group: 'giat', name: 'Aviváž', size: '1 l',
    labels: ['Vanilka', 'Broskev', 'Green Fantasy', 'Balzám', 'Fresh'],
    colors: ['#ddd352', '#ec8f5a', '#72c3a9', '#a26f9b', '#68b4db']
  },
  15: {
    group: 'toc', name: 'Balzám na vlasy, bílý', size: '1 l',
    labels: ['Láhev 1 l'],
    colors: ['#ddd3ee']
  },
  16: {
    group: 'toc', name: 'Balzám na vlasy', size: '500 ml',
    labels: ['Láhev 500 ml'],
    colors: ['#8fc8e8']
  },
  17: {
    group: 'tam', name: 'Devoré Aroma sprchový gel', size: '500 ml',
    labels: ['Orange + Canella', 'Nivamar + mořské řasy', 'Luční květy + Orange Fizz', 'Green Tea + mandarinka'],
    colors: ['#f95f9f', '#20a3d8', '#bd9664', '#29b35d']
  },
  18: {
    group: 'toc', name: 'Šampon na vlasy', size: '500 ml',
    labels: ['Žloutkový|s vanilkovou vůní', '7 bylin|pro mastné vlasy', 'Kopřiva|pro narušené vlasy', 'Aloe vera|pro jemné vlasy', 'Bříza|pro mastné vlasy'],
    colors: ['#e5e052', '#5ff1de', '#31bca8', '#f997a0', '#19e362']
  },
  19: {
    group: 'giat', name: 'Trim na nádobí', size: '1 l',
    labels: ['Pomeranč', 'Ostružiny', 'Jahody', 'Grep a čaj', 'Citrón', 'Banánová vůně', 'Jablko'],
    colors: ['#faa538', '#a5458a', '#f96846', '#dae651', '#48e3a1', '#c2b51f', '#a6e629']
  },
  20: {
    group: 'kem', name: 'Odlakovač nehtů', size: '100 ml',
    labels: ['Acetonový', 'Bezacetonový'],
    colors: ['#e1e4e8', '#e1e4e8']
  },
  21: {
    group: 'giat', name: 'Trim gel', size: '1,5 l',
    labels: ['Trim gel na praní', 'Trim color-gel'],
    colors: ['#65bfb9', '#0782bc']
  }
};
