<?php

namespace App\Http\Controllers;

use App\Services\MusicLibraryService;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Client\RequestException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\StreamedResponse;
use Throwable;

class MusicLibraryController extends Controller
{
    public function status(MusicLibraryService $library): JsonResponse
    {
        return response()->json($library->status());
    }

    public function search(Request $request, MusicLibraryService $library): JsonResponse
    {
        $validated = $request->validate([
            'q' => ['required', 'string', 'min:2', 'max:120'],
        ]);

        try {
            return response()->json([
                'songs' => $library->search($validated['q']),
            ]);
        } catch (ConnectionException|RequestException $exception) {
            report($exception);

            return response()->json([
                'message' => 'La biblioteca no respondió a la búsqueda.',
            ], 502);
        } catch (Throwable $exception) {
            return response()->json([
                'message' => $exception->getMessage(),
            ], 503);
        }
    }

    public function audio(Request $request, MusicLibraryService $library, string $id): StreamedResponse|JsonResponse
    {
        try {
            $upstream = $library->stream($id, $request->header('Range'));

            if (! in_array($upstream->status(), [200, 206], true)) {
                return response()->json([
                    'message' => 'La biblioteca no pudo entregar esta pista.',
                ], 502);
            }

            $body = $upstream->toPsrResponse()->getBody();
            $headers = [
                'Content-Type' => $upstream->header('Content-Type') ?: 'audio/mpeg',
                'Content-Disposition' => 'inline',
                'Cache-Control' => 'private, no-store',
            ];

            foreach (['Content-Length', 'Content-Range', 'Accept-Ranges'] as $header) {
                if ($value = $upstream->header($header)) {
                    $headers[$header] = $value;
                }
            }

            return response()->stream(static function () use ($body): void {
                while (! $body->eof()) {
                    echo $body->read(1024 * 64);
                    flush();
                }
            }, $upstream->status(), $headers);
        } catch (ConnectionException|RequestException $exception) {
            report($exception);

            return response()->json([
                'message' => 'No fue posible descargar la pista desde la biblioteca.',
            ], 502);
        } catch (Throwable $exception) {
            return response()->json([
                'message' => $exception->getMessage(),
            ], 503);
        }
    }
}
