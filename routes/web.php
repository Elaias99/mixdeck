<?php

use App\Http\Controllers\ConvertidorController;
use App\Http\Controllers\VideoSearchController;
use Illuminate\Support\Facades\Route;


/*
|--------------------------------------------------------------------------
| MixDeck
|--------------------------------------------------------------------------
*/

Route::get('/', function () {
    return view('welcome');
})->name('mixdeck.index');


/*
|--------------------------------------------------------------------------
| Búsqueda online
|--------------------------------------------------------------------------
*/

Route::get(
    '/buscar',
    [VideoSearchController::class, 'buscar']
)->name('videos.buscar');


/*
|--------------------------------------------------------------------------
| Conversión temporal
|--------------------------------------------------------------------------
*/

Route::post(
    '/convertir',
    [ConvertidorController::class, 'convertir']
)->name('convertidor.convertir');


/*
|--------------------------------------------------------------------------
| Sesión temporal
|--------------------------------------------------------------------------
*/

Route::get(
    '/session',
    [ConvertidorController::class, 'session']
)->name('convertidor.session');


Route::get(
    '/session/{id}/play',
    [ConvertidorController::class, 'reproducir']
)->name('convertidor.reproducir');


Route::get(
    '/session/{id}/download',
    [ConvertidorController::class, 'descargar']
)->name('convertidor.descargar');


Route::delete(
    '/session/{id}',
    [ConvertidorController::class, 'eliminar']
)->name('convertidor.eliminar');


Route::delete(
    '/session',
    [ConvertidorController::class, 'vaciar']
)->name('convertidor.vaciar');