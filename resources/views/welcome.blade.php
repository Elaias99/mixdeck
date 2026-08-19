<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="utf-8">

    <meta
        name="viewport"
        content="width=device-width, initial-scale=1"
    >

    <meta
        name="theme-color"
        content="#080a0c"
    >

    <meta
        name="csrf-token"
        content="{{ csrf_token() }}"
    >

    <title>MixDeck · Mezclador local</title>

    @vite([
        'resources/css/app.css',
        'resources/js/app.js'
    ])
</head>

<body>

    <div class="app-shell">

        {{-- ========================================================= --}}
        {{-- Barra superior --}}
        {{-- ========================================================= --}}

        <header class="topbar">

            <div class="brand-group">

                <a
                    class="brand"
                    href="/"
                    aria-label="MixDeck, inicio"
                >
                    MixDeck
                </a>

                <span
                    class="brand-divider"
                    aria-hidden="true"
                ></span>

                <p>
                    Mezclador local
                </p>

            </div>


            <div class="topbar__actions">

                <p class="privacy-note">
                    <span
                        class="privacy-dot"
                        aria-hidden="true"
                    ></span>

                    Procesamiento local
                </p>


                <button
                    class="library-toggle music-toggle"
                    type="button"
                    data-role="music-toggle"
                    aria-controls="music-panel"
                    aria-expanded="false"
                >

                    <span
                        class="library-toggle__status"
                        aria-hidden="true"
                    ></span>

                    Música

                </button>

            </div>

        </header>


        {{-- ========================================================= --}}
        {{-- Sidebar de música --}}
        {{-- ========================================================= --}}

        <div
            class="library-backdrop music-backdrop"
            data-role="music-backdrop"
            aria-hidden="true"
        ></div>


        <aside
            class="library-panel music-panel"
            id="music-panel"
            data-role="music-panel"
            role="dialog"
            aria-modal="true"
            aria-labelledby="music-panel-title"
            aria-hidden="true"
        >

            {{-- Cabecera --}}

            <header class="library-panel__header">

                <div>

                    <p>
                        Fuente temporal
                    </p>

                    <h2 id="music-panel-title">
                        Música
                    </h2>

                </div>


                <button
                    class="library-panel__close"
                    type="button"
                    data-role="music-close"
                    aria-label="Cerrar panel de música"
                >
                    ×
                </button>

            </header>


            {{-- Información de sesión --}}

            <section
                class="library-status music-session-status"
                aria-live="polite"
            >

                <span
                    class="library-status__dot"
                    aria-hidden="true"
                ></span>

                <div>

                    <strong>
                        Sesión temporal
                    </strong>

                    <p>
                        Las pistas obtenidas aquí no forman una biblioteca permanente.
                    </p>

                </div>

            </section>


            {{-- ===================================================== --}}
            {{-- Buscar online --}}
            {{-- ===================================================== --}}

            <form
                class="library-search music-search"
                data-role="music-search"
                role="search"
            >

                <label for="music-query">
                    Buscar música online
                </label>


                <div class="library-search__row">

                    <input
                        id="music-query"
                        data-role="music-query"
                        type="search"
                        minlength="2"
                        maxlength="200"
                        placeholder="Título, artista o palabras que recuerdes"
                        autocomplete="off"
                    >


                    <button
                        type="submit"
                        data-role="music-submit"
                    >
                        Buscar
                    </button>

                </div>


                <p
                    data-role="music-search-error"
                    hidden
                ></p>

            </form>


            {{-- ===================================================== --}}
            {{-- Resultados online --}}
            {{-- ===================================================== --}}

            <section
                class="music-source-section"
                aria-labelledby="online-results-title"
            >

                <header class="music-source-section__header">

                    <div>

                        <span>
                            Online
                        </span>

                        <strong id="online-results-title">
                            Resultados
                        </strong>

                    </div>


                    <small
                        data-role="music-results-count"
                    ></small>

                </header>


                <div
                    class="library-results music-results"
                    data-role="music-results"
                    aria-live="polite"
                >

                    <div class="library-empty">

                        <span aria-hidden="true">
                            ⌕
                        </span>

                        <strong>
                            Busca una canción
                        </strong>

                        <p>
                            Puedes escribir el título, artista o incluso una frase
                            que recuerdes.
                        </p>

                    </div>

                </div>

            </section>


            {{-- ===================================================== --}}
            {{-- Sesión temporal --}}
            {{-- ===================================================== --}}

            <section
                class="music-source-section music-session-section"
                aria-labelledby="session-title"
            >

                <header class="music-source-section__header">

                    <div>

                        <span>
                            Temporal
                        </span>

                        <strong id="session-title">
                            Sesión
                        </strong>

                    </div>


                    <button
                        type="button"
                        data-role="music-session-clear"
                        hidden
                    >
                        Vaciar
                    </button>

                </header>


                <div
                    class="library-results music-session-results"
                    data-role="music-session-results"
                    aria-live="polite"
                >

                    <div
                        class="library-empty"
                        data-role="music-session-empty"
                    >

                        <span aria-hidden="true">
                            ♫
                        </span>

                        <strong>
                            Todavía no hay pistas temporales
                        </strong>

                        <p>
                            Las canciones que cargues desde la búsqueda aparecerán aquí
                            durante esta sesión.
                        </p>

                    </div>

                </div>

            </section>


            {{-- Footer --}}

            <footer class="library-panel__footer">

                <span aria-hidden="true">
                    ●
                </span>

                Buscar · cargar · mezclar · descartar

            </footer>

        </aside>


        {{-- ========================================================= --}}
        {{-- Consola --}}
        {{-- ========================================================= --}}

        <main
            class="console"
            aria-label="Consola de mezcla"
        >

            @foreach (['a' => 'A', 'b' => 'B'] as $deckKey => $deckLabel)

                <section
                    class="deck deck--{{ $deckKey }}"
                    data-deck="{{ $deckKey }}"
                    aria-labelledby="deck-{{ $deckKey }}-title"
                >

                    <div
                        class="deck__accent"
                        aria-hidden="true"
                    ></div>


                    <header class="deck__header">

                        <h1 id="deck-{{ $deckKey }}-title">
                            Deck {{ $deckLabel }}
                        </h1>

                        <span
                            class="deck__state"
                            data-role="state"
                        >
                            Sin pista
                        </span>

                    </header>


                    {{-- Forma de onda --}}

                    <div
                        class="waveform"
                        data-role="drop-zone"
                    >

                        <canvas
                            data-role="waveform"
                            aria-hidden="true"
                        ></canvas>


                        <div
                            class="waveform__empty"
                            data-role="waveform-empty"
                        >

                            <span
                                class="waveform__line"
                                aria-hidden="true"
                            ></span>

                            <p>
                                La forma de onda aparecerá aquí
                            </p>

                            <small>
                                También puedes arrastrar un archivo al deck
                            </small>

                        </div>

                    </div>


                    {{-- Información de pista --}}

                    <div class="track-strip">

                        <div class="track-strip__identity">

                            <p
                                class="track-strip__title"
                                data-role="track-title"
                            >
                                Carga una canción
                            </p>

                            <p
                                class="track-strip__meta"
                                data-role="track-meta"
                            >
                                Audio local
                            </p>

                        </div>


                        <output
                            class="time-display"
                            data-role="time"
                            aria-label="Tiempo transcurrido"
                        >
                            00:00.0
                        </output>

                    </div>


                    {{-- Seek --}}

                    <label class="seek-control">

                        <span class="sr-only">
                            Posición de reproducción del Deck {{ $deckLabel }}
                        </span>

                        <input
                            data-role="seek"
                            type="range"
                            min="0"
                            max="100"
                            value="0"
                            step="0.01"
                            disabled
                        >

                    </label>


                    {{-- Tempo --}}

                    <section
                        class="tempo-panel"
                        aria-label="Tempo del Deck {{ $deckLabel }}"
                    >

                        <div class="tempo-panel__heading">

                            <span>
                                Tempo
                            </span>

                            <button
                                type="button"
                                data-role="tempo-reset"
                            >
                                Reset
                            </button>

                        </div>


                        <label class="tempo-control">

                            <span class="sr-only">
                                Variación de tempo del Deck {{ $deckLabel }}
                            </span>

                            <input
                                data-role="tempo"
                                type="range"
                                min="-50"
                                max="50"
                                value="0"
                                step="0.1"
                            >

                            <output data-role="tempo-readout">
                                +0.0%
                            </output>

                        </label>

                    </section>


                    {{-- Performance --}}

                    <section
                        class="performance-panel"
                        aria-label="Controles de performance del Deck {{ $deckLabel }}"
                    >

                        <header class="performance-panel__header">

                            <span>
                                Performance
                            </span>

                            <small>
                                Toca para marcar o saltar · Mantén para borrar
                            </small>

                        </header>


                        <div class="performance-panel__body">

                            {{-- BPM --}}

                            <div class="bpm-module">

                                <span>
                                    BPM
                                </span>

                                <output data-role="bpm">
                                    —
                                </output>

                                <small data-role="bpm-status">
                                    Sin analizar
                                </small>

                                <button
                                    type="button"
                                    data-role="sync"
                                    disabled
                                >
                                    Sync
                                </button>

                            </div>


                            {{-- Hot cues --}}

                            <div class="hotcue-module">

                                <span>
                                    Hot cue
                                </span>

                                <div class="hotcue-grid">

                                    @for ($cue = 1; $cue <= 4; $cue++)

                                        <button
                                            type="button"
                                            data-role="hotcue"
                                            data-hotcue="{{ $cue - 1 }}"
                                            aria-label="Hot cue {{ $cue }} del Deck {{ $deckLabel }}"
                                            disabled
                                        >

                                            <b>
                                                {{ $cue }}
                                            </b>

                                            <small>
                                                —
                                            </small>

                                        </button>

                                    @endfor

                                </div>

                            </div>


                            {{-- Loops --}}

                            <div class="loop-module">

                                <span>
                                    Beat loop
                                </span>


                                <div
                                    class="loop-lengths"
                                    role="group"
                                    aria-label="Duración del loop"
                                >

                                    @foreach (
                                        [
                                            0.5 => '1/2',
                                            1 => '1',
                                            2 => '2',
                                            4 => '4',
                                            8 => '8'
                                        ] as $beats => $label
                                    )

                                        <button
                                            class="{{ $beats == 4 ? 'is-selected' : '' }}"
                                            type="button"
                                            data-role="loop-length"
                                            data-beats="{{ $beats }}"
                                            disabled
                                        >
                                            {{ $label }}
                                        </button>

                                    @endforeach

                                </div>


                                <button
                                    class="loop-toggle"
                                    type="button"
                                    data-role="loop-toggle"
                                    aria-pressed="false"
                                    disabled
                                >
                                    Loop
                                </button>

                            </div>

                        </div>

                    </section>


                    {{-- Controles principales --}}

                    <div class="deck__controls">

                        <div class="transport-stack">

                            <button
                                class="control-button control-button--load"
                                type="button"
                                data-role="load"
                            >

                                <svg
                                    viewBox="0 0 24 24"
                                    aria-hidden="true"
                                >
                                    <path d="M3.75 6.75h5l1.5 2h10v9.5a1.5 1.5 0 0 1-1.5 1.5h-15a1.5 1.5 0 0 1-1.5-1.5v-10a1.5 1.5 0 0 1 1.5-1.5Z"></path>
                                    <path d="M2.25 10.25h19.5"></path>
                                </svg>

                                Cargar pista

                            </button>


                            <button
                                class="control-button control-button--play"
                                type="button"
                                data-role="play"
                                disabled
                            >

                                <svg
                                    class="icon-play"
                                    viewBox="0 0 24 24"
                                    aria-hidden="true"
                                >
                                    <path d="m8 5 10 7-10 7V5Z"></path>
                                </svg>

                                <svg
                                    class="icon-pause"
                                    viewBox="0 0 24 24"
                                    aria-hidden="true"
                                >
                                    <path d="M8 5v14M16 5v14"></path>
                                </svg>

                                <span data-role="play-label">
                                    Reproducir
                                </span>

                            </button>


                            <button
                                class="control-button"
                                type="button"
                                data-role="restart"
                                disabled
                            >

                                <svg
                                    viewBox="0 0 24 24"
                                    aria-hidden="true"
                                >
                                    <path d="M4.75 8.5V4.75H8.5"></path>
                                    <path d="M5.2 5.2A8.5 8.5 0 1 1 3.5 12"></path>
                                </svg>

                                Reiniciar

                            </button>

                        </div>


                        <button
                            class="platter"
                            type="button"
                            data-role="platter"
                            disabled
                            aria-label="Reproducir Deck {{ $deckLabel }}"
                        >

                            <span
                                class="platter__rim"
                                aria-hidden="true"
                            >

                                @for ($notch = 0; $notch < 24; $notch++)

                                    <i
                                        style="--notch: {{ $notch }}"
                                    ></i>

                                @endfor

                            </span>


                            <span
                                class="platter__disc"
                                aria-hidden="true"
                            >

                                <span class="platter__grooves"></span>

                                <span class="platter__label">
                                    <b>
                                        {{ $deckLabel }}
                                    </b>
                                </span>

                            </span>

                        </button>

                    </div>


                    <input
                        data-role="file"
                        type="file"
                        accept="audio/*,.mp3,.wav,.ogg,.m4a,.aac"
                        hidden
                    >

                    <audio
                        data-role="audio"
                        preload="metadata"
                    ></audio>

                </section>

            @endforeach


            {{-- ===================================================== --}}
            {{-- Mixer --}}
            {{-- ===================================================== --}}

            <section
                class="mixer"
                aria-labelledby="mixer-title"
            >

                <header class="mixer__header">

                    <h2 id="mixer-title">
                        Mezcla
                    </h2>

                    <p>
                        Salida maestra
                    </p>

                </header>


                <div class="mixer__body">

                    @foreach (
                        [
                            'a' => 'A',
                            'b' => 'B'
                        ] as $channelKey => $channelLabel
                    )

                        <section
                            class="channel-strip channel-strip--{{ $channelKey }}"
                            data-channel="{{ $channelKey }}"
                            aria-label="Canal {{ $channelLabel }}"
                        >

                            <h3>
                                Deck {{ $channelLabel }}
                            </h3>


                            <div class="channel-strip__knobs">

                                @foreach (
                                    [
                                        ['gain', 'Gain', -12, 12, 0],
                                        ['high', 'High', -12, 12, 0],
                                        ['mid', 'Mid', -12, 12, 0],
                                        ['low', 'Low', -12, 12, 0],
                                        ['filter', 'Filter', -1, 1, 0],
                                    ] as [$control, $label, $min, $max, $value]
                                )

                                    <label class="knob-control">

                                        <span class="knob-control__name">
                                            {{ $label }}
                                        </span>


                                        <span class="knob-control__dial">

                                            <input
                                                data-control="{{ $control }}"
                                                type="range"
                                                min="{{ $min }}"
                                                max="{{ $max }}"
                                                value="{{ $value }}"
                                                step="{{ $control === 'filter' ? '0.01' : '0.1' }}"
                                                aria-label="{{ $label }} del canal {{ $channelLabel }}"
                                            >

                                            <span
                                                class="knob-control__visual"
                                                aria-hidden="true"
                                            >
                                                <i></i>
                                            </span>

                                        </span>


                                        <output data-role="knob-value">
                                            {{ $control === 'filter' ? 'Centro' : '0.0 dB' }}
                                        </output>

                                    </label>

                                @endforeach

                            </div>


                            <div class="channel-strip__lower">

                                <div
                                    class="meter meter--channel"
                                    data-meter="{{ $channelKey }}"
                                    aria-label="Nivel del canal {{ $channelLabel }}"
                                >

                                    @for ($segment = 0; $segment < 18; $segment++)

                                        <i></i>

                                    @endfor

                                </div>


                                <label class="channel-fader">

                                    <span>
                                        Vol
                                    </span>


                                    <span class="channel-fader__rail">

                                        <input
                                            data-control="volume"
                                            type="range"
                                            min="0"
                                            max="1"
                                            value="0.82"
                                            step="0.01"
                                            aria-label="Volumen del canal {{ $channelLabel }}"
                                        >

                                    </span>


                                    <output data-role="volume-value">
                                        82
                                    </output>

                                </label>

                            </div>


                            <button
                                class="reset-button"
                                type="button"
                                data-role="channel-reset"
                            >
                                Reset
                            </button>

                        </section>

                    @endforeach


                    {{-- Master --}}

                    <section
                        class="master-strip"
                        aria-label="Salida maestra"
                    >

                        <h3>
                            Master
                        </h3>


                        <label class="knob-control knob-control--master">

                            <span class="knob-control__name">
                                Nivel
                            </span>


                            <span class="knob-control__dial">

                                <input
                                    data-role="master-volume"
                                    type="range"
                                    min="0"
                                    max="1.25"
                                    value="0.9"
                                    step="0.01"
                                    aria-label="Volumen maestro"
                                >

                                <span
                                    class="knob-control__visual"
                                    aria-hidden="true"
                                >
                                    <i></i>
                                </span>

                            </span>


                            <output data-role="master-value">
                                90%
                            </output>

                        </label>


                        <div class="master-meter-wrap">

                            <div
                                class="meter meter--master"
                                data-meter="master"
                                aria-label="Nivel maestro"
                            >

                                @for ($segment = 0; $segment < 24; $segment++)

                                    <i></i>

                                @endfor

                            </div>


                            <div
                                class="meter-scale"
                                aria-hidden="true"
                            >

                                <span>0</span>
                                <span>−12</span>
                                <span>−24</span>
                                <span>−36</span>
                                <span>−∞</span>

                            </div>

                        </div>

                    </section>

                </div>


                {{-- Crossfader --}}

                <div class="crossfader-panel">

                    <label class="crossfader">

                        <span class="crossfader__side crossfader__side--a">
                            A
                        </span>

                        <input
                            data-role="crossfader"
                            type="range"
                            min="-1"
                            max="1"
                            value="0"
                            step="0.01"
                        >

                        <span class="crossfader__side crossfader__side--b">
                            B
                        </span>

                    </label>


                    <output data-role="crossfader-readout">
                        Centro
                    </output>

                </div>

            </section>

        </main>


        {{-- ========================================================= --}}
        {{-- Barra inferior --}}
        {{-- ========================================================= --}}

        <footer class="statusbar">

            <p>
                MP3 · WAV · OGG · M4A
            </p>


            <div class="statusbar__health">

                <p>
                    <span aria-hidden="true"></span>
                    Limitador activo
                </p>

                <p>
                    <span aria-hidden="true"></span>
                    Procesamiento local
                </p>

            </div>

        </footer>

    </div>


    <div
        class="toast"
        data-role="toast"
        role="status"
        aria-live="polite"
    ></div>

</body>
</html>