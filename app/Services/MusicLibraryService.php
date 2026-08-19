<?php

namespace App\Services;

use Illuminate\Http\Client\PendingRequest;
use Illuminate\Http\Client\Response;
use Illuminate\Support\Facades\Http;
use RuntimeException;
use Throwable;

class MusicLibraryService
{
    public function isConfigured(): bool
    {
        $hasApiKey = filled(config('services.music_library.api_key'));
        $hasCredentials = filled(config('services.music_library.username'))
            && filled(config('services.music_library.password'));

        return filled(config('services.music_library.url')) && ($hasApiKey || $hasCredentials);
    }

    public function status(): array
    {
        $name = (string) config('services.music_library.name', 'Biblioteca musical');

        if (! $this->isConfigured()) {
            return [
                'configured' => false,
                'connected' => false,
                'name' => $name,
                'message' => 'Configura la biblioteca para activar la búsqueda automática.',
            ];
        }

        try {
            $response = $this->jsonRequest()
                ->timeout(5)
                ->get($this->endpoint('ping.view'), $this->authQuery());

            $root = $response->json('subsonic-response');
            $connected = $response->successful() && is_array($root) && ($root['status'] ?? null) === 'ok';

            return [
                'configured' => true,
                'connected' => $connected,
                'name' => $name,
                'message' => $connected
                    ? 'Biblioteca conectada y lista para cargar pistas.'
                    : 'La biblioteca respondió, pero rechazó la conexión.',
            ];
        } catch (Throwable) {
            return [
                'configured' => true,
                'connected' => false,
                'name' => $name,
                'message' => 'No fue posible contactar la biblioteca configurada.',
            ];
        }
    }

    public function search(string $query): array
    {
        $this->ensureConfigured();

        $response = $this->jsonRequest()->get($this->endpoint('search3.view'), [
            ...$this->authQuery(),
            'query' => $query,
            'artistCount' => 0,
            'albumCount' => 0,
            'songCount' => 30,
        ]);

        $response->throw();

        $root = $response->json('subsonic-response');
        if (! is_array($root) || ($root['status'] ?? null) !== 'ok') {
            $message = is_array($root) ? data_get($root, 'error.message') : null;
            throw new RuntimeException($message ?: 'La biblioteca devolvió una respuesta inválida.');
        }

        $songs = data_get($root, 'searchResult3.song', []);
        if (! is_array($songs)) {
            return [];
        }

        return array_values(array_map(static function (array $song): array {
            return [
                'id' => (string) ($song['id'] ?? ''),
                'title' => (string) ($song['title'] ?? $song['name'] ?? 'Sin título'),
                'artist' => (string) ($song['artist'] ?? 'Artista desconocido'),
                'album' => (string) ($song['album'] ?? ''),
                'duration' => max(0, (int) ($song['duration'] ?? 0)),
                'suffix' => strtolower((string) ($song['suffix'] ?? 'mp3')),
                'contentType' => (string) ($song['contentType'] ?? 'audio/mpeg'),
            ];
        }, array_filter($songs, static fn ($song): bool => is_array($song) && filled($song['id'] ?? null))));
    }

    public function stream(string $id, ?string $range = null): Response
    {
        $this->ensureConfigured();

        $request = Http::connectTimeout(4)
            ->timeout(45)
            ->withOptions(['stream' => true]);

        if ($range) {
            $request = $request->withHeaders(['Range' => $range]);
        }

        return $request->get($this->endpoint('stream.view'), [
            ...$this->authQuery(false),
            'id' => $id,
        ]);
    }

    private function jsonRequest(): PendingRequest
    {
        return Http::acceptJson()->connectTimeout(4)->timeout(12);
    }

    private function authQuery(bool $includeFormat = true): array
    {
        $query = [
            'v' => (string) config('services.music_library.version', '1.16.1'),
            'c' => (string) config('services.music_library.client', 'mixdeck'),
        ];

        if ($includeFormat) {
            $query['f'] = 'json';
        }

        $apiKey = (string) config('services.music_library.api_key');
        if ($apiKey !== '') {
            $query['apiKey'] = $apiKey;

            return $query;
        }

        $salt = bin2hex(random_bytes(8));
        $password = (string) config('services.music_library.password');
        $query['u'] = (string) config('services.music_library.username');
        $query['s'] = $salt;
        $query['t'] = md5($password.$salt);

        return $query;
    }

    private function endpoint(string $method): string
    {
        return rtrim((string) config('services.music_library.url'), '/').'/rest/'.$method;
    }

    private function ensureConfigured(): void
    {
        if (! $this->isConfigured()) {
            throw new RuntimeException('La biblioteca musical todavía no está configurada.');
        }
    }
}
