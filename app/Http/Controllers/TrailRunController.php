<?php

namespace App\Http\Controllers;

use Illuminate\Http\JsonResponse;
use Illuminate\View\View;

class TrailRunController extends Controller
{
    public function index(): View
    {
        return view('trail.index', [
            'event' => $this->getEventData(),
            'route' => $this->getRouteData(),
        ]);
    }

    public function routeGeoJson(): JsonResponse
    {
        return response()->json($this->getRouteData());
    }

    private function getEventData(): array
    {
        return [
            'name' => 'MERAPI RIDGE 10K',
            'date' => '24 Okt 2026',
            'location' => 'Kaliurang, Yogyakarta',
            'category' => '10K Trail',
            'distance_km' => '10 KM',
            'elevation_gain' => '+480 M',
            'cut_off_time' => '3 JAM',
            'hero_copy' => 'Sepuluh kilometer di lereng selatan Gunung Merapi. Lari dari Kaliurang melewati Bukit Turgo dan Plawangan Ridge, lalu turun lewat hutan pinus menuju garis finish. Rutenya menanjak dan teknikal, dengan pemandangan terbuka di sepanjang punggungan.',
            'about_paragraphs' => [
                'Merapi Ridge 10K adalah lomba trail run satu kategori yang digelar di kawasan Kaliurang, Yogyakarta. Rute berupa satu putaran penuh dengan titik tertinggi 1.375 meter di atas permukaan laut dan total tanjakan sekitar 480 meter. Pelari melewati jalur tanah, akar pohon, dan tangga batu yang cocok untuk pelari pemula yang sudah terbiasa dengan medan menanjak maupun pelari berpengalaman.',
                'Start dan finish berada di Kaliurang Basecamp. Batas waktu lomba adalah tiga jam, dengan tiga pos di sepanjang rute: Bukit Turgo, Plawangan Ridge, dan Hutan Pinus Merapi. Peserta wajib membawa perlengkapan dasar dan mengikuti penanda jalur selama lomba.',
            ],
        ];
    }

    private function getRouteData(): array
    {
        // Route
        $coordinates = [
            [110.4278, -7.5968, 895],
            [110.4264, -7.5945, 922],
            [110.4246, -7.5918, 960],
            [110.4228, -7.5889, 1015],
            [110.4215, -7.5858, 1072],
            [110.4210, -7.5824, 1138],
            [110.4222, -7.5792, 1196],
            [110.4248, -7.5768, 1254],
            [110.4282, -7.5748, 1318],
            [110.4316, -7.5738, 1375],
            [110.4352, -7.5752, 1342],
            [110.4380, -7.5781, 1278],
            [110.4394, -7.5818, 1204],
            [110.4388, -7.5856, 1132],
            [110.4370, -7.5892, 1068],
            [110.4348, -7.5924, 1008],
            [110.4322, -7.5948, 954],
            [110.4298, -7.5962, 918],
            [110.4278, -7.5968, 895],
        ];

        $checkpoints = [
            [
                'id' => 'cp-start',
                'code' => 'START',
                'name' => 'Kaliurang Basecamp',
                'km' => '0.0 KM',
                'elevation' => '895 M',
                'elevation_value' => 895,
                'progress' => 0.0,
                'coordinates' => [110.4278, -7.5968],
                'camera' => [
                    'center' => [110.4278, -7.5968],
                    'zoom' => 14.6,
                    'pitch' => 60,
                    'bearing' => -20,
                ],
            ],
            [
                'id' => 'cp-1',
                'code' => 'CP 01',
                'name' => 'Bukit Turgo',
                'km' => '2.8 KM',
                'elevation' => '1138 M',
                'elevation_value' => 1138,
                'progress' => 0.28,
                'coordinates' => [110.4210, -7.5824],
                'camera' => [
                    'center' => [110.4210, -7.5824],
                    'zoom' => 15.1,
                    'pitch' => 64,
                    'bearing' => 18,
                ],
            ],
            [
                'id' => 'cp-2',
                'code' => 'CP 02',
                'name' => 'Plawangan Ridge',
                'km' => '5.4 KM',
                'elevation' => '1375 M',
                'elevation_value' => 1375,
                'progress' => 0.54,
                'coordinates' => [110.4316, -7.5738],
                'camera' => [
                    'center' => [110.4316, -7.5738],
                    'zoom' => 14.8,
                    'pitch' => 58,
                    'bearing' => 135,
                ],
            ],
            [
                'id' => 'cp-3',
                'code' => 'CP 03',
                'name' => 'Hutan Pinus Merapi',
                'km' => '7.8 KM',
                'elevation' => '1132 M',
                'elevation_value' => 1132,
                'progress' => 0.78,
                'coordinates' => [110.4388, -7.5856],
                'camera' => [
                    'center' => [110.4388, -7.5856],
                    'zoom' => 14.9,
                    'pitch' => 62,
                    'bearing' => -145,
                ],
            ],
            [
                'id' => 'cp-finish',
                'code' => 'FINISH',
                'name' => 'Kaliurang Basecamp',
                'km' => '10.0 KM',
                'elevation' => '895 M',
                'elevation_value' => 895,
                'progress' => 1.0,
                'coordinates' => [110.4278, -7.5968],
                'camera' => [
                    'center' => [110.4302, -7.5855],
                    'zoom' => 13.7,
                    'pitch' => 58,
                    'bearing' => -16,
                ],
            ],
        ];

        return [
            'name' => 'Merapi 10K Loop',
            'center' => [110.4302, -7.5855],
            'zoom' => 13.7,
            'pitch' => 58,
            'bearing' => -16,
            'coordinates' => $coordinates,
            'checkpoints' => $checkpoints,
            'geojson' => [
                'type' => 'FeatureCollection',
                'features' => [
                    [
                        'type' => 'Feature',
                        'properties' => [
                            'name' => 'Merapi 10K Loop',
                            'distance_km' => 10,
                        ],
                        'geometry' => [
                            'type' => 'LineString',
                            'coordinates' => $coordinates,
                        ],
                    ],
                ],
            ],
        ];
    }
}
