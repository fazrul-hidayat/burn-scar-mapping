// =================================================================
// PEMETAAN AREA BEKAS TERBAKAR (BURN SCAR) MENGGUNAKAN NBR
// =================================================================

// 1. AREA OF INTEREST (AOI)
var aoi = ee.FeatureCollection("projects/neon-framing-487603-c9/assets/Kec_Sebangau");
Map.centerObject(aoi, 11);

// 2. PARAMETER WAKTU (Kita PERLEBAR waktunya biar satelit pasti dapat foto jernih!)
// Kondisi PRA Kemarau (Kita ambil 3 bulan: April - Juni 2026)
var praKemarauStart = '2026-04-01';
var praKemarauEnd = '2026-06-30';

// Kondisi PASCA Kemarau (Kita ambil Juli - Agustus 2026)
var pascaKemarauStart = '2026-08-01';
var pascaKemarauEnd = '2026-08-24';

// 3. FUNGSI MENGHITUNG NBR
var hitungNBR = function(image) {
  var nbr = image.normalizedDifference(['B8', 'B12']).rename('NBR');
  return image.addBands(nbr);
};

// 4. MEMANGGIL & MEMPROSES CITRA SENTINEL-2
var dataset = ee.ImageCollection('COPERNICUS/S2_SR_HARMONIZED')
  .filterBounds(aoi)
  // TOLERANSI AWAN/ASAP KITA NAIKKAN JADI 50%
  .filter(ee.Filter.lt('CLOUDY_PIXEL_PERCENTAGE', 50)) 
  .map(hitungNBR);

// Mengambil nilai TENGAH (median) agar asap/awan sesekali otomatis terbuang
var nbrPra = dataset.filterDate(praKemarauStart, praKemarauEnd).select('NBR').median();
var nbrPasca = dataset.filterDate(pascaKemarauStart, pascaKemarauEnd).select('NBR').median();

// 5. MENGHITUNG TINGKAT KEPARAHAN LUKA BAKAR (dNBR)
var lukaBakar = nbrPra.subtract(nbrPasca);

// 6. MENGATUR WARNA (Merah = Terbakar Parah, Kuning = Sedang, Hijau = Aman)
var burnVis = {
  min: 0.1,    // Batas bawah kerusakan ringan
  max: 0.5,    // Batas atas kerusakan parah (hangus)
  palette: ['lime', 'yellow', 'red'] // Hijau -> Kuning -> Merah
};

// 7. MENAMPILKAN KE PETA 
Map.setOptions('HYBRID');
// Kita buat transparan sedikit (0.7) agar foto satelit Google di bawahnya tetap terlihat
Map.addLayer(lukaBakar.clip(aoi), burnVis, 'Area Bekas Terbakar (Burn Scar)', true, 0.7);
Map.addLayer(aoi.style({color: 'white', fillColor: '00000000'}), {}, 'Batas Sebangau');

print('Memproses Peta Bekas Terbakar (Burn Scar)...');
print('Warna Merah menunjukkan area yang diprediksi hangus/kehilangan tajuk drastis pada bulan Agustus 2026.');

// =================================================================
// 8. EXPORT PETA BEKAS TERBAKAR (TIF) KE GOOGLE DRIVE
// =================================================================
Export.image.toDrive({
  image: lukaBakar.clip(aoi), 
  description: 'BurnScar_Sebangau_Agustus2026', 
  folder: 'GEE_Export', 
  scale: 10, // Resolusi tajam 10 meter (Sentinel-2)
  region: aoi, 
  fileFormat: 'GeoTIFF',
  maxPixels: 1e13 
});
