<?php

namespace Tests\Feature;

use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class MusicLibraryTest extends TestCase
{
    public function test_status_reports_an_unconfigured_library(): void
    {
        config([
            'services.music_library.url' => null,
            'services.music_library.api_key' => null,
            'services.music_library.username' => null,
            'services.music_library.password' => null,
        ]);

        $this->getJson('/api/library/status')
            ->assertOk()
            ->assertJson([
                'configured' => false,
                'connected' => false,
            ]);
    }

    public function test_library_endpoints_are_only_available_from_the_local_computer(): void
    {
        $this->withServerVariables(['REMOTE_ADDR' => '203.0.113.10'])
            ->getJson('/api/library/status')
            ->assertForbidden();
    }

    public function test_search_normalizes_subsonic_results(): void
    {
        $this->configureLibrary();

        Http::fake([
            'https://library.test/rest/search3.view*' => Http::response([
                'subsonic-response' => [
                    'status' => 'ok',
                    'searchResult3' => [
                        'song' => [[
                            'id' => 'track-123',
                            'title' => 'Fiesta eterna',
                            'artist' => 'Prueba DJ',
                            'album' => 'Noche',
                            'duration' => 213,
                            'suffix' => 'flac',
                            'contentType' => 'audio/flac',
                        ]],
                    ],
                ],
            ]),
        ]);

        $this->getJson('/api/library/search?q=fiesta')
            ->assertOk()
            ->assertJsonPath('songs.0.id', 'track-123')
            ->assertJsonPath('songs.0.title', 'Fiesta eterna')
            ->assertJsonPath('songs.0.artist', 'Prueba DJ')
            ->assertJsonPath('songs.0.duration', 213)
            ->assertJsonPath('songs.0.contentType', 'audio/flac');

        Http::assertSent(fn ($request): bool => $request->data()['apiKey'] === 'test-key'
            && $request->data()['query'] === 'fiesta');
    }

    public function test_audio_endpoint_proxies_the_complete_track(): void
    {
        $this->configureLibrary();

        Http::fake([
            'https://library.test/rest/stream.view*' => Http::response(
                'audio-bytes',
                200,
                ['Content-Type' => 'audio/mpeg'],
            ),
        ]);

        $response = $this->get('/api/library/audio/track-123');

        $response->assertOk()->assertHeader('Content-Type', 'audio/mpeg');
        $this->assertSame('audio-bytes', $response->streamedContent());
    }

    private function configureLibrary(): void
    {
        config([
            'services.music_library.name' => 'Biblioteca de prueba',
            'services.music_library.url' => 'https://library.test',
            'services.music_library.api_key' => 'test-key',
            'services.music_library.username' => null,
            'services.music_library.password' => null,
            'services.music_library.client' => 'mixdeck-tests',
            'services.music_library.version' => '1.16.1',
        ]);
    }
}
