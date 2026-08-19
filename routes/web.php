<?php

use App\Http\Controllers\MusicLibraryController;
use App\Http\Middleware\EnsureLocalRequest;
use Illuminate\Support\Facades\Route;

Route::get('/', function () {
    return view('welcome');
});

Route::prefix('api/library')->middleware(EnsureLocalRequest::class)->group(function () {
    Route::get('status', [MusicLibraryController::class, 'status'])->name('library.status');
    Route::get('search', [MusicLibraryController::class, 'search'])->name('library.search');
    Route::get('audio/{id}', [MusicLibraryController::class, 'audio'])
        ->where('id', '[A-Za-z0-9._:-]+')
        ->name('library.audio');
});
