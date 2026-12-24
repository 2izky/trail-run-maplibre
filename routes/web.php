<?php

use App\Http\Controllers\TrailRunController;
use Illuminate\Support\Facades\Route;

Route::get('/', [TrailRunController::class, 'index'])->name('trail.index');
Route::get('/api/route-10k', [TrailRunController::class, 'routeGeoJson'])->name('trail.route');
