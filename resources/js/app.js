import './bootstrap';


/*
|--------------------------------------------------------------------------
| Elementos generales
|--------------------------------------------------------------------------
*/

const AudioContextClass =
    window.AudioContext ||
    window.webkitAudioContext;

const toast =
    document.querySelector('[data-role="toast"]');

const crossfader =
    document.querySelector('[data-role="crossfader"]');

const crossfaderReadout =
    document.querySelector('[data-role="crossfader-readout"]');

const masterInput =
    document.querySelector('[data-role="master-volume"]');

const masterOutput =
    document.querySelector('[data-role="master-value"]');

const masterMeter =
    document.querySelector('[data-meter="master"]');


/*
|--------------------------------------------------------------------------
| Sidebar de música
|--------------------------------------------------------------------------
*/

const musicToggle =
    document.querySelector('[data-role="music-toggle"]');

const musicPanel =
    document.querySelector('[data-role="music-panel"]');

const musicBackdrop =
    document.querySelector('[data-role="music-backdrop"]');

const musicClose =
    document.querySelector('[data-role="music-close"]');

const musicSearch =
    document.querySelector('[data-role="music-search"]');

const musicQuery =
    document.querySelector('[data-role="music-query"]');

const musicSubmit =
    document.querySelector('[data-role="music-submit"]');

const musicSearchError =
    document.querySelector('[data-role="music-search-error"]');

const musicResults =
    document.querySelector('[data-role="music-results"]');

const musicResultsCount =
    document.querySelector('[data-role="music-results-count"]');

const musicSessionResults =
    document.querySelector('[data-role="music-session-results"]');

const musicSessionClear =
    document.querySelector('[data-role="music-session-clear"]');


/*
|--------------------------------------------------------------------------
| CSRF
|--------------------------------------------------------------------------
*/

const csrfToken = document
    .querySelector('meta[name="csrf-token"]')
    ?.getAttribute('content');


/*
|--------------------------------------------------------------------------
| Estado global de audio
|--------------------------------------------------------------------------
*/

let audioContext = null;
let masterGain = null;
let masterLimiter = null;
let masterAnalyser = null;
let masterMeterData = null;

let toastTimer = null;


/*
|--------------------------------------------------------------------------
| Decks
|--------------------------------------------------------------------------
*/

const deckElements =
    Array.from(
        document.querySelectorAll('[data-deck]')
    );

const decks = deckElements.map((root) => {
    const key = root.dataset.deck;

    const channelRoot =
        document.querySelector(
            '[data-channel="' + key + '"]'
        );

    const controls = Object.fromEntries(
        Array.from(
            channelRoot.querySelectorAll(
                '[data-control]'
            )
        ).map(
            (input) => [
                input.dataset.control,
                input,
            ]
        )
    );

    return {
        key,

        root,

        channelRoot,

        controls,

        accent:
            key === 'a'
                ? '#38c7f2'
                : '#ff6459',

        audio:
            root.querySelector(
                '[data-role="audio"]'
            ),

        fileInput:
            root.querySelector(
                '[data-role="file"]'
            ),

        loadButton:
            root.querySelector(
                '[data-role="load"]'
            ),

        playButton:
            root.querySelector(
                '[data-role="play"]'
            ),

        playLabel:
            root.querySelector(
                '[data-role="play-label"]'
            ),

        restartButton:
            root.querySelector(
                '[data-role="restart"]'
            ),

        platterButton:
            root.querySelector(
                '[data-role="platter"]'
            ),

        platterDisc:
            root.querySelector(
                '.platter__disc'
            ),

        tempoInput:
            root.querySelector(
                '[data-role="tempo"]'
            ),

        tempoOutput:
            root.querySelector(
                '[data-role="tempo-readout"]'
            ),

        tempoReset:
            root.querySelector(
                '[data-role="tempo-reset"]'
            ),

        bpmOutput:
            root.querySelector(
                '[data-role="bpm"]'
            ),

        bpmStatus:
            root.querySelector(
                '[data-role="bpm-status"]'
            ),

        syncButton:
            root.querySelector(
                '[data-role="sync"]'
            ),

        hotCueButtons:
            Array.from(
                root.querySelectorAll(
                    '[data-role="hotcue"]'
                )
            ),

        loopLengthButtons:
            Array.from(
                root.querySelectorAll(
                    '[data-role="loop-length"]'
                )
            ),

        loopToggle:
            root.querySelector(
                '[data-role="loop-toggle"]'
            ),

        seekInput:
            root.querySelector(
                '[data-role="seek"]'
            ),

        timeOutput:
            root.querySelector(
                '[data-role="time"]'
            ),

        title:
            root.querySelector(
                '[data-role="track-title"]'
            ),

        meta:
            root.querySelector(
                '[data-role="track-meta"]'
            ),

        stateLabel:
            root.querySelector(
                '[data-role="state"]'
            ),

        dropZone:
            root.querySelector(
                '[data-role="drop-zone"]'
            ),

        canvas:
            root.querySelector(
                '[data-role="waveform"]'
            ),

        waveformEmpty:
            root.querySelector(
                '[data-role="waveform-empty"]'
            ),

        meter:
            document.querySelector(
                '[data-meter="' + key + '"]'
            ),

        resetButton:
            channelRoot.querySelector(
                '[data-role="channel-reset"]'
            ),

        objectUrl: null,

        audioBuffer: null,

        waveformPeaks: null,

        fileMeta: '',

        sourceNode: null,

        trimNode: null,

        highNode: null,

        midNode: null,

        lowNode: null,

        filterNode: null,

        volumeNode: null,

        analyserNode: null,

        crossfadeNode: null,

        meterData: null,

        isLoaded: false,

        isPlaying: false,

        crossfadeValue:
            Math.SQRT1_2,

        bpm: null,

        beatOffset: 0,

        analysisId: 0,

        hotCues: [
            null,
            null,
            null,
            null,
        ],

        loopBeats: 4,

        loopActive: false,

        loopStart: 0,

        loopEnd: 0,
    };
});


/*
|--------------------------------------------------------------------------
| HTTP
|--------------------------------------------------------------------------
*/

async function requestJson(
    url,
    options = {}
) {
    const response =
        await fetch(
            url,
            {
                ...options,

                credentials:
                    'same-origin',

                headers: {
                    Accept:
                        'application/json',

                    'X-Requested-With':
                        'XMLHttpRequest',

                    ...(csrfToken
                        ? {
                            'X-CSRF-TOKEN':
                                csrfToken,
                        }
                        : {}),

                    ...(options.headers ?? {}),
                },
            }
        );

    const contentType =
        response.headers.get(
            'content-type'
        ) ?? '';

    let data = null;

    if (
        contentType.includes(
            'application/json'
        )
    ) {
        data =
            await response.json();
    }

    if (!response.ok) {
        const error =
            new Error(
                data?.message ??
                'Ocurrió un error inesperado.'
            );

        error.status =
            response.status;

        error.data =
            data;

        throw error;
    }

    return data;
}


/*
|--------------------------------------------------------------------------
| Toast
|--------------------------------------------------------------------------
*/

function showToast(message) {
    if (!toast) {
        return;
    }

    window.clearTimeout(
        toastTimer
    );

    toast.textContent =
        message;

    toast.classList.add(
        'is-visible'
    );

    toastTimer =
        window.setTimeout(
            () => {
                toast.classList.remove(
                    'is-visible'
                );
            },
            3200
        );
}


/*
|--------------------------------------------------------------------------
| Helpers
|--------------------------------------------------------------------------
*/

function formatTime(seconds) {
    if (
        !Number.isFinite(seconds) ||
        seconds < 0
    ) {
        return '00:00.0';
    }

    const minutes =
        Math.floor(
            seconds / 60
        );

    const remaining =
        seconds -
        minutes * 60;

    return (
        String(minutes)
            .padStart(2, '0')
        +
        ':'
        +
        remaining
            .toFixed(1)
            .padStart(4, '0')
    );
}


function formatDuration(seconds) {
    const value =
        Number(seconds);

    if (
        !Number.isFinite(value) ||
        value <= 0
    ) {
        return '—';
    }

    return formatTime(value)
        .slice(0, -2);
}


function formatViews(views) {
    const value =
        Number(views);

    if (
        !Number.isFinite(value) ||
        value < 0
    ) {
        return '';
    }

    return new Intl.NumberFormat(
        'es',
        {
            notation: 'compact',
            maximumFractionDigits: 1,
        }
    ).format(value);
}


function formatBytes(bytes) {
    const value =
        Number(bytes);

    if (
        !Number.isFinite(value) ||
        value <= 0
    ) {
        return '';
    }

    const units = [
        'B',
        'KB',
        'MB',
        'GB',
    ];

    const index =
        Math.min(
            Math.floor(
                Math.log(value) /
                Math.log(1024)
            ),
            units.length - 1
        );

    const result =
        value /
        Math.pow(
            1024,
            index
        );

    return (
        result.toFixed(
            index === 0
                ? 0
                : 1
        )
        +
        ' '
        +
        units[index]
    );
}


function safeTrackFileName(value) {
    return String(value ?? '')
        .replace(
            /[<>:"/\\|?*\u0000-\u001F]/g,
            ''
        )
        .replace(
            /\s+/g,
            ' '
        )
        .trim()
        .slice(0, 120)
        || 'pista';
}


function getFileExtension(
    fileName
) {
    const segments =
        fileName.split('.');

    return segments.length > 1
        ? segments
            .pop()
            .toUpperCase()
        : 'AUDIO';
}


function cleanTrackName(
    fileName
) {
    return fileName
        .replace(
            /\.[^/.]+$/,
            ''
        )
        .replace(
            /[_-]+/g,
            ' '
        )
        .trim();
}


function mimeTypeForExtension(extension) {
    const types = {
        mp3: 'audio/mpeg',
        m4a: 'audio/mp4',
        aac: 'audio/aac',
        ogg: 'audio/ogg',
        opus: 'audio/ogg',
        webm: 'audio/webm',
        wav: 'audio/wav',
    };

    return types[
        String(extension || '')
            .toLowerCase()
    ] || 'application/octet-stream';
}


/*
|--------------------------------------------------------------------------
| Motor de audio
|--------------------------------------------------------------------------
*/

function setAudioParam(
    parameter,
    value
) {
    if (
        !parameter ||
        !audioContext
    ) {
        return;
    }

    parameter.setTargetAtTime(
        value,
        audioContext.currentTime,
        0.012
    );
}


function setFilterValue(
    deck,
    value
) {
    if (
        !deck.filterNode ||
        !audioContext
    ) {
        return;
    }

    if (
        Math.abs(value) < 0.025
    ) {
        deck.filterNode.type =
            'allpass';

        deck.filterNode.frequency
            .setValueAtTime(
                1000,
                audioContext.currentTime
            );

        return;
    }

    if (value < 0) {
        deck.filterNode.type =
            'highpass';

        const frequency =
            20 *
            Math.pow(
                250,
                Math.abs(value)
            );

        setAudioParam(
            deck.filterNode.frequency,
            frequency
        );

        return;
    }

    deck.filterNode.type =
        'lowpass';

    const frequency =
        20000 *
        Math.pow(
            0.02,
            value
        );

    setAudioParam(
        deck.filterNode.frequency,
        frequency
    );
}


function applyChannelControl(
    deck,
    control,
    value
) {
    if (control === 'gain') {
        setAudioParam(
            deck.trimNode?.gain,
            Math.pow(
                10,
                value / 20
            )
        );
    }

    if (control === 'high') {
        setAudioParam(
            deck.highNode?.gain,
            value
        );
    }

    if (control === 'mid') {
        setAudioParam(
            deck.midNode?.gain,
            value
        );
    }

    if (control === 'low') {
        setAudioParam(
            deck.lowNode?.gain,
            value
        );
    }

    if (control === 'filter') {
        setFilterValue(
            deck,
            value
        );
    }

    if (control === 'volume') {
        setAudioParam(
            deck.volumeNode?.gain,
            value
        );
    }
}


function configureFilter(
    node,
    type,
    frequency,
    gain = 0,
    q = 0.8
) {
    node.type =
        type;

    node.frequency.value =
        frequency;

    node.gain.value =
        gain;

    node.Q.value =
        q;
}


function ensureAudioGraph() {
    if (!AudioContextClass) {
        showToast(
            'Este navegador no ofrece Web Audio API.'
        );

        return false;
    }

    if (!audioContext) {
        audioContext =
            new AudioContextClass();

        masterGain =
            audioContext.createGain();

        masterLimiter =
            audioContext
                .createDynamicsCompressor();

        masterAnalyser =
            audioContext
                .createAnalyser();

        masterAnalyser.fftSize =
            256;

        masterAnalyser
            .smoothingTimeConstant =
            0.78;

        masterMeterData =
            new Uint8Array(
                masterAnalyser
                    .frequencyBinCount
            );

        masterGain.gain.value =
            Number(
                masterInput.value
            );

        masterLimiter.threshold.value =
            -3;

        masterLimiter.knee.value =
            3;

        masterLimiter.ratio.value =
            20;

        masterLimiter.attack.value =
            0.003;

        masterLimiter.release.value =
            0.25;

        masterGain
            .connect(
                masterLimiter
            )
            .connect(
                masterAnalyser
            )
            .connect(
                audioContext.destination
            );
    }

    decks.forEach(
        (deck) => {
            if (deck.sourceNode) {
                return;
            }

            deck.sourceNode =
                audioContext
                    .createMediaElementSource(
                        deck.audio
                    );

            deck.trimNode =
                audioContext
                    .createGain();

            deck.highNode =
                audioContext
                    .createBiquadFilter();

            deck.midNode =
                audioContext
                    .createBiquadFilter();

            deck.lowNode =
                audioContext
                    .createBiquadFilter();

            deck.filterNode =
                audioContext
                    .createBiquadFilter();

            deck.volumeNode =
                audioContext
                    .createGain();

            deck.analyserNode =
                audioContext
                    .createAnalyser();

            deck.crossfadeNode =
                audioContext
                    .createGain();

            configureFilter(
                deck.highNode,
                'highshelf',
                8000
            );

            configureFilter(
                deck.midNode,
                'peaking',
                1000,
                0,
                0.9
            );

            configureFilter(
                deck.lowNode,
                'lowshelf',
                250
            );

            configureFilter(
                deck.filterNode,
                'allpass',
                1000
            );

            deck.analyserNode.fftSize =
                256;

            deck.analyserNode
                .smoothingTimeConstant =
                0.78;

            deck.meterData =
                new Uint8Array(
                    deck.analyserNode
                        .frequencyBinCount
                );

            deck.crossfadeNode.gain.value =
                deck.crossfadeValue;

            deck.sourceNode
                .connect(
                    deck.trimNode
                )
                .connect(
                    deck.highNode
                )
                .connect(
                    deck.midNode
                )
                .connect(
                    deck.lowNode
                )
                .connect(
                    deck.filterNode
                )
                .connect(
                    deck.volumeNode
                )
                .connect(
                    deck.analyserNode
                )
                .connect(
                    deck.crossfadeNode
                )
                .connect(
                    masterGain
                );

            Object
                .entries(
                    deck.controls
                )
                .forEach(
                    ([control, input]) => {
                        applyChannelControl(
                            deck,
                            control,
                            Number(
                                input.value
                            )
                        );
                    }
                );
        }
    );

    return true;
}


async function resumeAudioContext() {
    if (!ensureAudioGraph()) {
        return false;
    }

    if (
        audioContext.state ===
        'suspended'
    ) {
        await audioContext.resume();
    }

    return true;
}


/*
|--------------------------------------------------------------------------
| Estado del deck
|--------------------------------------------------------------------------
*/

function setPlayingState(
    deck,
    isPlaying
) {
    deck.isPlaying =
        isPlaying;

    deck.playButton
        .classList
        .toggle(
            'is-playing',
            isPlaying
        );

    deck.playLabel.textContent =
        isPlaying
            ? 'Pausar'
            : 'Reproducir';

    const action =
        isPlaying
            ? 'Pausar'
            : 'Reproducir';

    deck.playButton
        .setAttribute(
            'aria-label',
            action +
            ' Deck ' +
            deck.key.toUpperCase()
        );

    deck.platterButton
        .setAttribute(
            'aria-label',
            action +
            ' Deck ' +
            deck.key.toUpperCase()
        );

    deck.stateLabel.textContent =
        isPlaying
            ? 'Reproduciendo'
            : (
                deck.isLoaded
                    ? 'Lista'
                    : 'Sin pista'
            );
}


async function togglePlayback(
    deck
) {
    if (!deck.isLoaded) {
        showToast(
            'Carga una pista en el Deck '
            +
            deck.key.toUpperCase()
            +
            ' primero.'
        );

        return;
    }

    try {
        await resumeAudioContext();

        if (deck.audio.paused) {
            await deck.audio.play();
        } else {
            deck.audio.pause();
        }
    } catch (error) {
        console.error(error);

        showToast(
            'No fue posible reproducir este archivo.'
        );
    }
}


function setControlAvailability(
    deck,
    enabled
) {
    deck.playButton.disabled =
        !enabled;

    deck.restartButton.disabled =
        !enabled;

    deck.platterButton.disabled =
        !enabled;

    deck.seekInput.disabled =
        !enabled;
}


function updatePerformanceAvailability() {
    decks.forEach(
        (deck) => {
            const otherDeck =
                decks.find(
                    (candidate) =>
                        candidate !== deck
                );

            deck.hotCueButtons.forEach(
                (button) => {
                    button.disabled =
                        !deck.isLoaded;
                }
            );

            deck.loopLengthButtons.forEach(
                (button) => {
                    button.disabled =
                        !deck.isLoaded ||
                        !deck.bpm;
                }
            );

            deck.loopToggle.disabled =
                !deck.isLoaded ||
                !deck.bpm;

            deck.syncButton.disabled =
                !deck.bpm ||
                !otherDeck?.bpm;
        }
    );
}


function updateBpmReadout(
    deck
) {
    if (!deck.bpm) {
        deck.bpmOutput.textContent =
            '—';

        return;
    }

    const effectiveBpm =
        deck.bpm *
        deck.audio.playbackRate;

    deck.bpmOutput.textContent =
        effectiveBpm.toFixed(1);

    deck.bpmStatus.textContent =
        Math.abs(
            deck.audio.playbackRate - 1
        ) > 0.001
            ? 'Original ' +
                deck.bpm.toFixed(1)
            : 'Detectado';
}


function resetPerformanceState(
    deck
) {
    deck.analysisId += 1;

    deck.bpm = null;

    deck.beatOffset = 0;

    deck.hotCues = [
        null,
        null,
        null,
        null,
    ];

    deck.loopActive = false;

    deck.loopStart = 0;

    deck.loopEnd = 0;

    deck.bpmOutput.textContent =
        '—';

    deck.bpmStatus.textContent =
        'Analizando';

    deck.loopToggle
        .classList
        .remove(
            'is-active'
        );

    deck.loopToggle
        .setAttribute(
            'aria-pressed',
            'false'
        );

    deck.hotCueButtons.forEach(
        (button) => {
            button.classList.remove(
                'is-stored'
            );

            button
                .querySelector('small')
                .textContent =
                '—';
        }
    );

    updatePerformanceAvailability();
}


/*
|--------------------------------------------------------------------------
| BPM
|--------------------------------------------------------------------------
*/

function analyseBpm(
    audioBuffer
) {
    const channel =
        audioBuffer
            .getChannelData(0);

    const sampleRate =
        audioBuffer.sampleRate;

    const frameSize =
        1024;

    const hopSize =
        512;

    const maxSamples =
        Math.min(
            channel.length,
            sampleRate * 180
        );

    const frameCount =
        Math.max(
            0,
            Math.floor(
                (
                    maxSamples -
                    frameSize
                ) /
                hopSize
            )
        );

    if (frameCount < 64) {
        return null;
    }

    const energy =
        new Float32Array(
            frameCount
        );

    const onset =
        new Float32Array(
            frameCount
        );

    let previous = 0;

    for (
        let frame = 0;
        frame < frameCount;
        frame++
    ) {
        const start =
            frame *
            hopSize;

        let sum = 0;

        for (
            let sample = start;
            sample < start + frameSize;
            sample += 8
        ) {
            const value =
                channel[sample] || 0;

            sum +=
                value *
                value;
        }

        const rms =
            Math.sqrt(
                sum /
                (frameSize / 8)
            );

        energy[frame] =
            rms;

        onset[frame] =
            Math.max(
                0,
                rms -
                previous * 1.04
            );

        previous =
            rms;
    }

    const framesPerSecond =
        sampleRate /
        hopSize;

    const minLag =
        Math.floor(
            framesPerSecond *
            60 /
            180
        );

    const maxLag =
        Math.ceil(
            framesPerSecond *
            60 /
            70
        );

    let bestLag = 0;
    let bestScore = 0;
    let scoreTotal = 0;
    let scoreCount = 0;

    for (
        let lag = minLag;
        lag <= maxLag;
        lag++
    ) {
        let score = 0;
        let magnitudeA = 0;
        let magnitudeB = 0;

        for (
            let index = lag;
            index < onset.length;
            index++
        ) {
            score +=
                onset[index] *
                onset[index - lag];

            magnitudeA +=
                onset[index] *
                onset[index];

            magnitudeB +=
                onset[index - lag] *
                onset[index - lag];
        }

        score /=
            Math.sqrt(
                magnitudeA *
                magnitudeB
            ) || 1;

        scoreTotal +=
            score;

        scoreCount +=
            1;

        if (
            score >
            bestScore
        ) {
            bestScore =
                score;

            bestLag =
                lag;
        }
    }

    if (
        !bestLag ||
        bestScore <
            Math.max(
                0.08,
                (
                    scoreTotal /
                    scoreCount
                ) *
                1.08
            )
    ) {
        return null;
    }

    let bpm =
        60 *
        framesPerSecond /
        bestLag;

    while (bpm < 78) {
        bpm *= 2;
    }

    while (bpm > 165) {
        bpm /= 2;
    }

    const searchFrames =
        Math.min(
            onset.length,
            Math.floor(
                framesPerSecond *
                30
            )
        );

    let strongestFrame = 0;

    for (
        let index = 1;
        index < searchFrames;
        index++
    ) {
        if (
            onset[index] >
            onset[strongestFrame]
        ) {
            strongestFrame =
                index;
        }
    }

    return {
        bpm:
            Math.round(
                bpm * 10
            ) / 10,

        beatOffset:
            strongestFrame *
            hopSize /
            sampleRate,
    };
}


function syncDeck(deck) {
    const otherDeck =
        decks.find(
            (candidate) =>
                candidate !== deck
        );

    if (
        !deck.bpm ||
        !otherDeck?.bpm
    ) {
        showToast(
            'Analiza una pista en ambos decks antes de sincronizar.'
        );

        return;
    }

    const targetBpm =
        otherDeck.bpm *
        otherDeck.audio.playbackRate;

    const targetRate =
        Math.max(
            0.5,
            Math.min(
                1.5,
                targetBpm /
                deck.bpm
            )
        );

    deck.tempoInput.value =
        String(
            (
                targetRate - 1
            ) * 100
        );

    deck.tempoInput
        .dispatchEvent(
            new Event('input')
        );

    if (
        Number.isFinite(
            deck.audio.duration
        )
        &&
        Number.isFinite(
            otherDeck.audio.duration
        )
    ) {
        const otherBeatDuration =
            60 /
            otherDeck.bpm;

        const deckBeatDuration =
            60 /
            deck.bpm;

        const otherPhase =
            (
                (
                    (
                        otherDeck.audio.currentTime -
                        otherDeck.beatOffset
                    ) %
                    otherBeatDuration
                )
                +
                otherBeatDuration
            )
            %
            otherBeatDuration
            /
            otherBeatDuration;

        const currentBeat =
            Math.max(
                0,
                Math.floor(
                    (
                        deck.audio.currentTime -
                        deck.beatOffset
                    )
                    /
                    deckBeatDuration
                )
            );

        deck.audio.currentTime =
            Math.min(
                deck.audio.duration,

                deck.beatOffset
                +
                (
                    currentBeat +
                    otherPhase
                )
                *
                deckBeatDuration
            );
    }

    showToast(
        'Deck '
        +
        deck.key.toUpperCase()
        +
        ' sincronizado a '
        +
        targetBpm.toFixed(1)
        +
        ' BPM.'
    );
}


/*
|--------------------------------------------------------------------------
| Hot cues
|--------------------------------------------------------------------------
*/

function setHotCue(
    deck,
    index
) {
    if (!deck.isLoaded) {
        return;
    }

    const storedTime =
        deck.hotCues[index];

    if (
        storedTime === null
    ) {
        deck.hotCues[index] =
            deck.audio.currentTime;

        const button =
            deck.hotCueButtons[index];

        button.classList.add(
            'is-stored'
        );

        button
            .querySelector('small')
            .textContent =
            formatTime(
                deck.audio.currentTime
            ).slice(0, -2);

        showToast(
            'Hot cue '
            +
            (index + 1)
            +
            ' guardado en el Deck '
            +
            deck.key.toUpperCase()
            +
            '.'
        );

        return;
    }

    seekDeck(
        deck,
        storedTime
    );
}


function clearHotCue(
    deck,
    index
) {
    if (
        deck.hotCues[index] ===
        null
    ) {
        return;
    }

    deck.hotCues[index] =
        null;

    const button =
        deck.hotCueButtons[index];

    button.classList.remove(
        'is-stored'
    );

    button
        .querySelector('small')
        .textContent =
        '—';

    showToast(
        'Hot cue '
        +
        (index + 1)
        +
        ' borrado.'
    );
}


/*
|--------------------------------------------------------------------------
| Loop
|--------------------------------------------------------------------------
*/

function setLoopState(
    deck,
    active
) {
    if (
        active &&
        (
            !deck.isLoaded ||
            !deck.bpm
        )
    ) {
        return;
    }

    deck.loopActive =
        active;

    if (active) {
        const beatDuration =
            60 /
            deck.bpm;

        const beatIndex =
            Math.max(
                0,
                Math.floor(
                    (
                        deck.audio.currentTime -
                        deck.beatOffset
                    )
                    /
                    beatDuration
                )
            );

        deck.loopStart =
            Math.max(
                0,
                deck.beatOffset
                +
                beatIndex *
                beatDuration
            );

        deck.loopEnd =
            Math.min(
                deck.audio.duration,

                deck.loopStart
                +
                deck.loopBeats *
                beatDuration
            );
    }

    deck.loopToggle
        .classList
        .toggle(
            'is-active',
            active
        );

    deck.loopToggle
        .setAttribute(
            'aria-pressed',
            String(active)
        );

    deck.loopToggle.textContent =
        active
            ? 'Loop on'
            : 'Loop';
}


/*
|--------------------------------------------------------------------------
| Forma de onda
|--------------------------------------------------------------------------
*/

async function decodeWaveform(
    deck,
    file
) {
    const analysisId =
        deck.analysisId;

    try {
        const data =
            await file.arrayBuffer();

        deck.audioBuffer =
            await audioContext
                .decodeAudioData(
                    data.slice(0)
                );

        deck.waveformPeaks =
            createWaveformPeaks(
                deck.audioBuffer
            );

        drawWaveform(
            deck
        );

        await new Promise(
            (resolve) =>
                window.setTimeout(
                    resolve,
                    20
                )
        );

        const result =
            analyseBpm(
                deck.audioBuffer
            );

        if (
            analysisId !==
            deck.analysisId
        ) {
            return;
        }

        if (result) {
            deck.bpm =
                result.bpm;

            deck.beatOffset =
                result.beatOffset;

            updateBpmReadout(
                deck
            );
        } else {
            deck.bpmStatus.textContent =
                'No detectado';
        }

        updatePerformanceAvailability();

    } catch (error) {
        deck.audioBuffer =
            null;

        deck.waveformPeaks =
            null;

        console.warn(
            'No se pudo decodificar la forma de onda.',
            error
        );

        deck.bpmStatus.textContent =
            'No detectado';

        updatePerformanceAvailability();

        drawWaveform(
            deck
        );
    }
}


function createWaveformPeaks(
    audioBuffer,
    binCount = 1600
) {
    const channel =
        audioBuffer
            .getChannelData(0);

    const blockSize =
        Math.max(
            1,
            Math.floor(
                channel.length /
                binCount
            )
        );

    const peaks =
        new Float32Array(
            binCount
        );

    for (
        let bin = 0;
        bin < binCount;
        bin++
    ) {
        const start =
            bin *
            blockSize;

        const end =
            Math.min(
                channel.length,
                start +
                blockSize
            );

        const step =
            Math.max(
                1,
                Math.floor(
                    blockSize /
                    96
                )
            );

        let peak = 0;

        for (
            let index = start;
            index < end;
            index += step
        ) {
            peak =
                Math.max(
                    peak,
                    Math.abs(
                        channel[index]
                    )
                );
        }

        peaks[bin] =
            peak;
    }

    return peaks;
}


async function loadTrack(
    deck,
    file,
    metadata = {}
) {
    if (
        !file ||
        (
            !file.type.startsWith(
                'audio/'
            )
            &&
            !/\.(mp3|wav|ogg|m4a|aac|webm|opus)$/i.test(file.name)
        )
    ) {
        showToast(
            'Selecciona un archivo de audio compatible.'
        );

        return;
    }

    if (!ensureAudioGraph()) {
        return;
    }

    deck.audio.pause();

    setPlayingState(
        deck,
        false
    );

    setControlAvailability(
        deck,
        false
    );

    deck.isLoaded =
        false;

    resetPerformanceState(
        deck
    );

    if (deck.objectUrl) {
        URL.revokeObjectURL(
            deck.objectUrl
        );
    }

    deck.objectUrl =
        URL.createObjectURL(
            file
        );

    deck.audioBuffer =
        null;

    deck.waveformPeaks =
        null;

    deck.audio.src =
        deck.objectUrl;

    deck.audio.load();

    deck.title.textContent =
        metadata.title
        ||
        cleanTrackName(
            file.name
        )
        ||
        file.name;

    deck.fileMeta =
        metadata.meta
        ||
        (
            getFileExtension(
                file.name
            )
            +
            ' · '
            +
            (
                file.size /
                1024 /
                1024
            ).toFixed(1)
            +
            ' MB'
        );

    deck.meta.textContent =
        deck.fileMeta;

    deck.timeOutput.textContent =
        '00:00.0';

    deck.stateLabel.textContent =
        'Analizando';

    deck.waveformEmpty
        .classList
        .add(
            'is-hidden'
        );

    deck.seekInput.value =
        '0';

    deck.seekInput.style
        .setProperty(
            '--range-progress',
            '0%'
        );

    decodeWaveform(
        deck,
        file
    );
}


function drawWaveform(
    deck
) {
    const canvas =
        deck.canvas;

    const rect =
        canvas
            .getBoundingClientRect();

    const ratio =
        Math.max(
            1,
            window.devicePixelRatio ||
            1
        );

    const width =
        Math.max(
            1,
            Math.floor(
                rect.width *
                ratio
            )
        );

    const height =
        Math.max(
            1,
            Math.floor(
                rect.height *
                ratio
            )
        );

    if (
        canvas.width !== width ||
        canvas.height !== height
    ) {
        canvas.width =
            width;

        canvas.height =
            height;
    }

    const context =
        canvas.getContext('2d');

    context.clearRect(
        0,
        0,
        width,
        height
    );

    if (
        !deck.waveformPeaks
    ) {
        return;
    }

    const progress =
        deck.audio.duration
            ? deck.audio.currentTime /
                deck.audio.duration
            : 0;

    const progressX =
        Math.floor(
            width *
            progress
        );

    const center =
        height / 2;

    const maxAmplitude =
        height * 0.42;

    context.lineWidth =
        Math.max(
            1,
            ratio
        );

    context.lineCap =
        'round';

    for (
        let x = 0;
        x < width;
        x += Math.max(
            1,
            Math.floor(ratio)
        )
    ) {
        const peakIndex =
            Math.min(
                deck.waveformPeaks.length - 1,

                Math.floor(
                    (
                        x /
                        width
                    )
                    *
                    deck.waveformPeaks.length
                )
            );

        const lineHeight =
            Math.max(
                ratio,

                deck.waveformPeaks[
                    peakIndex
                ]
                *
                maxAmplitude
            );

        context.strokeStyle =
            x <= progressX
                ? deck.accent
                : 'rgba(137, 148, 157, 0.44)';

        context.beginPath();

        context.moveTo(
            x + 0.5,
            center -
            lineHeight
        );

        context.lineTo(
            x + 0.5,
            center +
            lineHeight
        );

        context.stroke();
    }

    context.strokeStyle =
        deck.accent;

    context.lineWidth =
        Math.max(
            1.5,
            1.5 * ratio
        );

    context.beginPath();

    context.moveTo(
        progressX,
        0
    );

    context.lineTo(
        progressX,
        height
    );

    context.stroke();
}


/*
|--------------------------------------------------------------------------
| Progreso
|--------------------------------------------------------------------------
*/

function seekDeck(
    deck,
    value
) {
    if (
        !deck.isLoaded ||
        !Number.isFinite(
            deck.audio.duration
        )
    ) {
        return;
    }

    deck.audio.currentTime =
        Math.max(
            0,
            Math.min(
                deck.audio.duration,
                value
            )
        );

    updateDeckProgress(
        deck
    );
}


function updateDeckProgress(
    deck
) {
    const duration =
        deck.audio.duration;

    const currentTime =
        deck.audio.currentTime;

    const progress =
        Number.isFinite(duration)
        &&
        duration > 0
            ? currentTime /
                duration
            : 0;

    deck.timeOutput.textContent =
        formatTime(
            currentTime
        );

    deck.seekInput.max =
        Number.isFinite(
            duration
        )
            ? String(duration)
            : '100';

    deck.seekInput.value =
        String(
            currentTime || 0
        );

    deck.seekInput.style
        .setProperty(
            '--range-progress',
            (
                progress *
                100
            ).toFixed(2)
            +
            '%'
        );

    deck.platterDisc.style
        .setProperty(
            '--platter-rotation',

            (
                (
                    currentTime ||
                    0
                )
                *
                42
            ).toFixed(2)
            +
            'deg'
        );

    drawWaveform(
        deck
    );
}


/*
|--------------------------------------------------------------------------
| Medidores
|--------------------------------------------------------------------------
*/

function readAnalyserLevel(
    analyser,
    data
) {
    if (
        !analyser ||
        !data
    ) {
        return 0;
    }

    analyser
        .getByteFrequencyData(
            data
        );

    let total = 0;

    for (
        let index = 0;
        index < data.length;
        index++
    ) {
        const normalized =
            data[index] /
            255;

        total +=
            normalized *
            normalized;
    }

    return Math.min(
        1,
        Math.sqrt(
            total /
            data.length
        )
        *
        1.55
    );
}


function paintMeter(
    meter,
    level
) {
    if (!meter) {
        return;
    }

    const segments =
        Array.from(
            meter.children
        );

    const activeSegments =
        Math.round(
            level *
            segments.length
        );

    segments.forEach(
        (segment, index) => {
            segment.classList.toggle(
                'is-active',
                index <
                activeSegments
            );
        }
    );
}


/*
|--------------------------------------------------------------------------
| Knobs
|--------------------------------------------------------------------------
*/

function updateKnob(
    input,
    output,
    formatter
) {
    const value =
        Number(
            input.value
        );

    const normalized =
        (
            value -
            Number(input.min)
        )
        /
        (
            Number(input.max)
            -
            Number(input.min)
        );

    input.parentElement.style
        .setProperty(
            '--knob-angle',

            (
                -135 +
                normalized *
                270
            ).toFixed(1)
            +
            'deg'
        );

    if (output) {
        output.textContent =
            formatter(value);
    }
}


function formatDb(value) {
    return (
        (
            value > 0
                ? '+'
                : ''
        )
        +
        value.toFixed(1)
        +
        ' dB'
    );
}


function formatFilter(value) {
    if (
        Math.abs(value) <
        0.025
    ) {
        return 'Centro';
    }

    return (
        (
            value < 0
                ? 'HP '
                : 'LP '
        )
        +
        Math.round(
            Math.abs(value) *
            100
        )
        +
        '%'
    );
}


/*
|--------------------------------------------------------------------------
| Crossfader
|--------------------------------------------------------------------------
*/

function updateCrossfader() {
    const value =
        Number(
            crossfader.value
        );

    const normalized =
        (
            value + 1
        ) /
        2;

    const gainA =
        Math.cos(
            normalized *
            Math.PI *
            0.5
        );

    const gainB =
        Math.sin(
            normalized *
            Math.PI *
            0.5
        );

    decks[0].crossfadeValue =
        gainA;

    decks[1].crossfadeValue =
        gainB;

    setAudioParam(
        decks[0]
            .crossfadeNode
            ?.gain,
        gainA
    );

    setAudioParam(
        decks[1]
            .crossfadeNode
            ?.gain,
        gainB
    );

    crossfader.style
        .setProperty(
            '--range-progress',
            (
                normalized *
                100
            ).toFixed(1)
            +
            '%'
        );

    if (
        Math.abs(value) <
        0.04
    ) {
        crossfaderReadout
            .textContent =
            'Centro';

        return;
    }

    if (value < 0) {
        crossfaderReadout
            .textContent =
            'Deck A · '
            +
            Math.round(
                Math.abs(value) *
                100
            )
            +
            '%';

        return;
    }

    crossfaderReadout
        .textContent =
        'Deck B · '
        +
        Math.round(
            value *
            100
        )
        +
        '%';
}


/*
|--------------------------------------------------------------------------
| Loop de animación
|--------------------------------------------------------------------------
*/

function animationLoop() {
    decks.forEach(
        (deck) => {
            if (
                deck.loopActive
                &&
                deck.isPlaying
                &&
                deck.audio.currentTime
                    >=
                    deck.loopEnd -
                    0.018
            ) {
                deck.audio.currentTime =
                    deck.loopStart
                    +
                    Math.max(
                        0,
                        deck.audio.currentTime
                        -
                        deck.loopEnd
                    );
            }

            if (
                deck.isLoaded
            ) {
                updateDeckProgress(
                    deck
                );
            }

            paintMeter(
                deck.meter,

                readAnalyserLevel(
                    deck.analyserNode,
                    deck.meterData
                )
            );
        }
    );

    paintMeter(
        masterMeter,

        readAnalyserLevel(
            masterAnalyser,
            masterMeterData
        )
    );

    window.requestAnimationFrame(
        animationLoop
    );
}


/*
|--------------------------------------------------------------------------
| Sidebar de música
|--------------------------------------------------------------------------
*/

function setMusicOpen(open) {
    /*
     * Conservamos "is-library-open"
     * porque el CSS actual ya utiliza
     * esa clase para abrir el sidebar.
     */
    document.body
        .classList
        .toggle(
            'is-library-open',
            open
        );

    musicToggle
        ?.setAttribute(
            'aria-expanded',
            String(open)
        );

    musicPanel
        ?.setAttribute(
            'aria-hidden',
            String(!open)
        );

    musicBackdrop
        ?.setAttribute(
            'aria-hidden',
            String(!open)
        );

    if (open) {
        window.setTimeout(
            () => {
                musicQuery
                    ?.focus();
            },
            80
        );

        cargarSesionMusical();
    } else {
        musicToggle
            ?.focus();
    }
}


function setMusicSearching(
    searching
) {
    if (musicSubmit) {
        musicSubmit.disabled =
            searching;

        musicSubmit.textContent =
            searching
                ? 'Buscando...'
                : 'Buscar';
    }

    if (musicQuery) {
        musicQuery.disabled =
            searching;
    }
}


/*
|--------------------------------------------------------------------------
| Render genérico del sidebar
|--------------------------------------------------------------------------
*/

function createEmptyState(
    title,
    message,
    symbol = '⌁'
) {
    const empty =
        document.createElement(
            'div'
        );

    empty.className =
        'library-empty';

    const icon =
        document.createElement(
            'span'
        );

    icon.setAttribute(
        'aria-hidden',
        'true'
    );

    icon.textContent =
        symbol;

    const heading =
        document.createElement(
            'strong'
        );

    heading.textContent =
        title;

    const copy =
        document.createElement(
            'p'
        );

    copy.textContent =
        message;

    empty.append(
        icon,
        heading,
        copy
    );

    return empty;
}


function renderMusicEmpty(
    title,
    message,
    symbol = '⌁'
) {
    if (!musicResults) {
        return;
    }

    musicResults.replaceChildren(
        createEmptyState(
            title,
            message,
            symbol
        )
    );
}


/*
|--------------------------------------------------------------------------
| Búsqueda online
|--------------------------------------------------------------------------
*/

async function searchMusic(
    query
) {
    setMusicSearching(
        true
    );

    musicSearchError.hidden =
        true;

    musicSearchError.textContent =
        '';

    musicResultsCount.textContent =
        '';

    renderMusicEmpty(
        'Buscando',
        'Consultando resultados online…',
        '⌕'
    );

    try {
        const response =
            await requestJson(
                '/buscar?q='
                +
                encodeURIComponent(
                    query
                )
                +
                '&limite=10'
            );

        const videos =
            Array.isArray(
                response?.data
            )
                ? response.data
                : [];

        renderMusicResults(
            videos
        );

    } catch (error) {
        renderMusicEmpty(
            'La búsqueda falló',
            error.message,
            '!'
        );

        if (
            error.status === 422 &&
            error.data?.errors?.q
        ) {
            musicSearchError.textContent =
                error.data.errors.q[0];

            musicSearchError.hidden =
                false;
        }

    } finally {
        setMusicSearching(
            false
        );

        musicQuery
            ?.focus();
    }
}


function renderMusicResults(
    videos
) {
    if (!musicResults) {
        return;
    }

    musicResultsCount.textContent =
        videos.length
            ? (
                videos.length
                +
                (
                    videos.length === 1
                        ? ' resultado'
                        : ' resultados'
                )
            )
            : '';

    if (!videos.length) {
        renderMusicEmpty(
            'Sin coincidencias',
            'Prueba con otro título, artista o frase.',
            '?'
        );

        return;
    }

    const fragment =
        document.createDocumentFragment();

    videos.forEach(
        (video, index) => {
            fragment.appendChild(
                createMusicResultRow(
                    video,
                    index
                )
            );
        }
    );

    musicResults.replaceChildren(
        fragment
    );
}


function createMusicResultRow(
    video,
    index
) {
    const row =
        document.createElement(
            'article'
        );

    row.className =
        'library-result music-result';


    const number =
        document.createElement(
            'span'
        );

    number.className =
        'library-result__index';

    number.textContent =
        String(
            index + 1
        ).padStart(
            2,
            '0'
        );


    const identity =
        document.createElement(
            'div'
        );

    identity.className =
        'library-result__identity';


    const title =
        document.createElement(
            'strong'
        );

    title.textContent =
        video.title ||
        'Sin título';


    const meta =
        document.createElement(
            'span'
        );

    const metaParts = [];

    if (video.author) {
        metaParts.push(
            video.author
        );
    }

    if (video.duration) {
        metaParts.push(
            formatDuration(
                video.duration
            )
        );
    }

    if (video.views) {
        metaParts.push(
            formatViews(
                video.views
            )
            +
            ' vistas'
        );
    }

    meta.textContent =
        metaParts.join(
            ' · '
        );


    identity.append(
        title,
        meta
    );


    const actions =
        document.createElement(
            'div'
        );

    actions.className =
        'library-result__actions';


    ['a', 'b'].forEach(
        (deckKey) => {
            const button =
                document.createElement(
                    'button'
                );

            button.type =
                'button';

            button.textContent =
                deckKey.toUpperCase();

            button.setAttribute(
                'aria-label',

                'Cargar '
                +
                video.title
                +
                ' en el Deck '
                +
                deckKey.toUpperCase()
            );

            button.addEventListener(
                'click',
                () => {
                    loadOnlineTrack(
                        video,
                        deckKey,
                        row
                    );
                }
            );

            actions.appendChild(
                button
            );
        }
    );


    row.append(
        number,
        identity,
        actions
    );

    return row;
}


/*
|--------------------------------------------------------------------------
| Convertir resultado online y cargarlo al deck
|--------------------------------------------------------------------------
*/

async function loadOnlineTrack(
    video,
    deckKey,
    row
) {
    const deck =
        decks.find(
            (candidate) =>
                candidate.key ===
                deckKey
        );

    if (
        !deck ||
        row.classList.contains(
            'is-loading'
        )
    ) {
        return;
    }

    row.classList.add(
        'is-loading'
    );

    row
        .querySelectorAll(
            'button'
        )
        .forEach(
            (button) => {
                button.disabled =
                    true;
            }
        );

    const previousState =
        deck.stateLabel.textContent;

    deck.stateLabel.textContent =
        'Obteniendo';

    showToast(
        'Preparando '
        +
        (video.title || 'la pista')
        +
        ' para el Deck '
        +
        deckKey.toUpperCase()
        +
        '…'
    );

    try {
        /*
         * Convertimos SIEMPRE a MP3 porque
         * MixDeck trabaja con pistas de audio.
         */
        const conversionResponse =
            await requestJson(
                '/convertir',
                {
                    method:
                        'POST',

                    headers: {
                        'Content-Type':
                            'application/json',
                    },

                    body:
                        JSON.stringify({
                            url:
                                video.url,

                            formato:
                                'mp3',
                        }),
                }
            );

        const conversion =
            conversionResponse?.data;

        if (
            !conversion?.id
        ) {
            throw new Error(
                'El servidor no devolvió una pista válida.'
            );
        }

        await loadConversionIntoDeck(
            conversion,
            deck,
            {
                title:
                    video.title,

                author:
                    video.author,
            }
        );

        await cargarSesionMusical();

    } catch (error) {
        deck.stateLabel.textContent =
            deck.isLoaded
                ? 'Lista'
                : previousState;

        showToast(
            error.message
        );

    } finally {
        row.classList.remove(
            'is-loading'
        );

        row
            .querySelectorAll(
                'button'
            )
            .forEach(
                (button) => {
                    button.disabled =
                        false;
                }
            );
    }
}


/*
|--------------------------------------------------------------------------
| Descargar temporal desde Laravel y convertir a File
|--------------------------------------------------------------------------
*/

async function loadConversionIntoDeck(
    conversion,
    deck,
    metadata = {}
) {
    deck.stateLabel.textContent =
        'Cargando';

    const id =
        encodeURIComponent(
            conversion.id
        );

    const response =
        await fetch(
            `/session/${id}/play`,
            {
                credentials:
                    'same-origin',

                headers: {
                    Accept:
                        'audio/*',

                    'X-Requested-With':
                        'XMLHttpRequest',
                },
            }
        );

    if (!response.ok) {
        let message =
            'No fue posible obtener la pista temporal.';

        try {
            const data =
                await response.json();

            if (data?.message) {
                message =
                    data.message;
            }
        } catch {
            //
        }

        throw new Error(
            message
        );
    }

    const blob =
        await response.blob();

    if (!blob.size) {
        throw new Error(
            'El servidor devolvió un archivo vacío.'
        );
    }

    const extension =
        String(
            conversion.format ||
            'mp3'
        )
        .toLowerCase();

    const baseName =
        metadata.title
        ||
        conversion.filename
        ||
        'pista';

    const fileName =
        safeTrackFileName(
            baseName.replace(
                /\.[^/.]+$/,
                ''
            )
        )
        +
        '.'
        +
        extension;

    const file =
        new File(
            [blob],
            fileName,
            {
                type:
                    blob.type ||
                    mimeTypeForExtension(
                        extension
                    ),

                lastModified:
                    Date.now(),
            }
        );

    const metaParts = [];

    if (metadata.author) {
        metaParts.push(
            metadata.author
        );
    }

    metaParts.push(
        'ONLINE'
    );

    metaParts.push(
        (
            file.size /
            1024 /
            1024
        ).toFixed(1)
        +
        ' MB'
    );

    await loadTrack(
        deck,
        file,
        {
            title:
                metadata.title
                ||
                cleanTrackName(
                    file.name
                ),

            meta:
                metaParts.join(
                    ' · '
                ),
        }
    );
}


/*
|--------------------------------------------------------------------------
| Sesión temporal
|--------------------------------------------------------------------------
*/

async function cargarSesionMusical() {
    if (!musicSessionResults) {
        return;
    }

    try {
        const response =
            await requestJson(
                '/session'
            );

        const conversions =
            Array.isArray(
                response?.data
            )
                ? response.data
                : [];

        renderMusicSession(
            conversions
        );

    } catch (error) {
        musicSessionResults
            .replaceChildren(
                createEmptyState(
                    'No fue posible cargar la sesión',
                    error.message,
                    '!'
                )
            );

        if (musicSessionClear) {
            musicSessionClear.hidden =
                true;
        }
    }
}


function renderMusicSession(
    conversions
) {
    /*
     * MixDeck solo utiliza audio.
     */
    const audioConversions =
        conversions.filter(
            (conversion) =>
                [
                    'mp3',
                    'm4a',
                    'webm',
                    'opus',
                    'ogg',
                    'aac',
                    'wav'
                ].includes(
                    String(
                        conversion.format ||
                        ''
                    ).toLowerCase()
                )
        );

    if (
        !audioConversions.length
    ) {
        musicSessionResults
            .replaceChildren(
                createEmptyState(
                    'Todavía no hay pistas temporales',
                    'Las canciones cargadas desde la búsqueda aparecerán aquí durante esta sesión.',
                    '♫'
                )
            );

        if (musicSessionClear) {
            musicSessionClear.hidden =
                true;
        }

        return;
    }

    if (musicSessionClear) {
        musicSessionClear.hidden =
            false;
    }

    const fragment =
        document.createDocumentFragment();

    audioConversions.forEach(
        (conversion, index) => {
            fragment.appendChild(
                createSessionRow(
                    conversion,
                    index
                )
            );
        }
    );

    musicSessionResults
        .replaceChildren(
            fragment
        );
}


function createSessionRow(
    conversion,
    index
) {
    const row =
        document.createElement(
            'article'
        );

    row.className =
        'library-result music-session-result';


    const number =
        document.createElement(
            'span'
        );

    number.className =
        'library-result__index';

    number.textContent =
        String(
            index + 1
        ).padStart(
            2,
            '0'
        );


    const identity =
        document.createElement(
            'div'
        );

    identity.className =
        'library-result__identity';


    const title =
        document.createElement(
            'strong'
        );

    title.textContent =
        conversion.filename ||
        'Pista temporal';


    const meta =
        document.createElement(
            'span'
        );



    const parts = [
        String(
            conversion.format || 'audio'
        ).toUpperCase(),
    ];




    if (
        conversion.size
    ) {
        parts.push(
            formatBytes(
                conversion.size
            )
        );
    }

    meta.textContent =
        parts.join(
            ' · '
        );


    identity.append(
        title,
        meta
    );


    const actions =
        document.createElement(
            'div'
        );

    actions.className =
        'library-result__actions';


    ['a', 'b'].forEach(
        (deckKey) => {
            const button =
                document.createElement(
                    'button'
                );

            button.type =
                'button';

            button.textContent =
                deckKey.toUpperCase();

            button.setAttribute(
                'aria-label',

                'Cargar '
                +
                (
                    conversion.filename ||
                    'pista'
                )
                +
                ' en el Deck '
                +
                deckKey.toUpperCase()
            );

            button.addEventListener(
                'click',
                () => {
                    loadSessionTrack(
                        conversion,
                        deckKey,
                        row
                    );
                }
            );

            actions.appendChild(
                button
            );
        }
    );


    row.append(
        number,
        identity,
        actions
    );

    return row;
}


async function loadSessionTrack(
    conversion,
    deckKey,
    row
) {
    const deck =
        decks.find(
            (candidate) =>
                candidate.key ===
                deckKey
        );

    if (
        !deck ||
        row.classList.contains(
            'is-loading'
        )
    ) {
        return;
    }

    row.classList.add(
        'is-loading'
    );

    row
        .querySelectorAll(
            'button'
        )
        .forEach(
            (button) => {
                button.disabled =
                    true;
            }
        );

    try {
        showToast(
            'Cargando '
            +
            (
                conversion.filename ||
                'pista'
            )
            +
            ' en el Deck '
            +
            deckKey.toUpperCase()
            +
            '…'
        );

        await loadConversionIntoDeck(
            conversion,
            deck,
            {
                title:
                    cleanTrackName(
                        conversion.filename ||
                        'pista.mp3'
                    ),
            }
        );

    } catch (error) {
        showToast(
            error.message
        );

    } finally {
        row.classList.remove(
            'is-loading'
        );

        row
            .querySelectorAll(
                'button'
            )
            .forEach(
                (button) => {
                    button.disabled =
                        false;
                }
            );
    }
}


async function clearMusicSession() {
    const confirmed =
        window.confirm(
            '¿Quieres eliminar todas las pistas temporales de esta sesión?'
        );

    if (!confirmed) {
        return;
    }

    if (musicSessionClear) {
        musicSessionClear.disabled =
            true;
    }

    try {
        await requestJson(
            '/session',
            {
                method:
                    'DELETE',
            }
        );

        await cargarSesionMusical();

        showToast(
            'Sesión temporal vaciada.'
        );

    } catch (error) {
        showToast(
            error.message
        );

    } finally {
        if (musicSessionClear) {
            musicSessionClear.disabled =
                false;
        }
    }
}


/*
|--------------------------------------------------------------------------
| Eventos de los decks
|--------------------------------------------------------------------------
*/

decks.forEach(
    (deck) => {
        deck.audio.preservesPitch =
            true;


        deck.loadButton
            .addEventListener(
                'click',
                () => {
                    deck.fileInput.click();
                }
            );


        deck.fileInput
            .addEventListener(
                'change',
                (event) => {
                    loadTrack(
                        deck,
                        event.target.files[0]
                    );

                    event.target.value =
                        '';
                }
            );


        deck.playButton
            .addEventListener(
                'click',
                () => {
                    togglePlayback(
                        deck
                    );
                }
            );


        deck.platterButton
            .addEventListener(
                'click',
                () => {
                    togglePlayback(
                        deck
                    );
                }
            );


        deck.restartButton
            .addEventListener(
                'click',
                () => {
                    seekDeck(
                        deck,
                        0
                    );
                }
            );


        deck.seekInput
            .addEventListener(
                'input',
                () => {
                    seekDeck(
                        deck,
                        Number(
                            deck.seekInput.value
                        )
                    );
                }
            );


        /*
        |--------------------------------------------------------------------------
        | Tempo
        |--------------------------------------------------------------------------
        */

        deck.tempoInput
            .addEventListener(
                'input',
                () => {
                    const value =
                        Number(
                            deck.tempoInput.value
                        );

                    deck.audio.playbackRate =
                        1 +
                        value /
                        100;

                    const range =
                        Number(
                            deck.tempoInput.max
                        )
                        -
                        Number(
                            deck.tempoInput.min
                        );

                    const progress =
                        (
                            value -
                            Number(
                                deck.tempoInput.min
                            )
                        )
                        /
                        range;

                    deck.tempoInput.style
                        .setProperty(
                            '--range-progress',
                            (
                                progress *
                                100
                            ).toFixed(1)
                            +
                            '%'
                        );

                    deck.tempoOutput
                        .textContent =
                        (
                            value >= 0
                                ? '+'
                                : ''
                        )
                        +
                        value.toFixed(1)
                        +
                        '%';

                    updateBpmReadout(
                        deck
                    );
                }
            );


        deck.tempoReset
            .addEventListener(
                'click',
                () => {
                    deck.tempoInput.value =
                        '0';

                    deck.tempoInput
                        .dispatchEvent(
                            new Event(
                                'input'
                            )
                        );
                }
            );


        deck.syncButton
            .addEventListener(
                'click',
                () => {
                    syncDeck(
                        deck
                    );
                }
            );


        /*
        |--------------------------------------------------------------------------
        | Hot cues
        |--------------------------------------------------------------------------
        */

        deck.hotCueButtons
            .forEach(
                (button, index) => {
                    let holdTimer =
                        null;

                    let longPressHandled =
                        false;

                    button
                        .addEventListener(
                            'pointerdown',
                            () => {
                                longPressHandled =
                                    false;

                                holdTimer =
                                    window.setTimeout(
                                        () => {
                                            longPressHandled =
                                                true;

                                            clearHotCue(
                                                deck,
                                                index
                                            );
                                        },
                                        650
                                    );
                            }
                        );

                    [
                        'pointerup',
                        'pointercancel',
                        'pointerleave',
                    ].forEach(
                        (eventName) => {
                            button
                                .addEventListener(
                                    eventName,
                                    () => {
                                        window.clearTimeout(
                                            holdTimer
                                        );
                                    }
                                );
                        }
                    );

                    button
                        .addEventListener(
                            'click',
                            () => {
                                if (
                                    longPressHandled
                                ) {
                                    longPressHandled =
                                        false;

                                    return;
                                }

                                setHotCue(
                                    deck,
                                    index
                                );
                            }
                        );

                    button
                        .addEventListener(
                            'contextmenu',
                            (event) => {
                                event
                                    .preventDefault();

                                clearHotCue(
                                    deck,
                                    index
                                );
                            }
                        );
                }
            );


        /*
        |--------------------------------------------------------------------------
        | Loops
        |--------------------------------------------------------------------------
        */

        deck.loopLengthButtons
            .forEach(
                (button) => {
                    button
                        .addEventListener(
                            'click',
                            () => {
                                deck.loopBeats =
                                    Number(
                                        button.dataset.beats
                                    );

                                deck.loopLengthButtons
                                    .forEach(
                                        (candidate) => {
                                            candidate
                                                .classList
                                                .toggle(
                                                    'is-selected',
                                                    candidate ===
                                                    button
                                                );
                                        }
                                    );

                                if (
                                    deck.loopActive
                                ) {
                                    setLoopState(
                                        deck,
                                        true
                                    );
                                }
                            }
                        );
                }
            );


        deck.loopToggle
            .addEventListener(
                'click',
                () => {
                    setLoopState(
                        deck,
                        !deck.loopActive
                    );
                }
            );


        /*
        |--------------------------------------------------------------------------
        | Canal
        |--------------------------------------------------------------------------
        */

        Object
            .entries(
                deck.controls
            )
            .forEach(
                ([control, input]) => {
                    input
                        .addEventListener(
                            'input',
                            () => {
                                const value =
                                    Number(
                                        input.value
                                    );

                                applyChannelControl(
                                    deck,
                                    control,
                                    value
                                );

                                if (
                                    control ===
                                    'volume'
                                ) {
                                    input.style
                                        .setProperty(
                                            '--range-progress',
                                            (
                                                value *
                                                100
                                            ).toFixed(0)
                                            +
                                            '%'
                                        );

                                    deck.channelRoot
                                        .querySelector(
                                            '[data-role="volume-value"]'
                                        )
                                        .textContent =
                                        Math.round(
                                            value *
                                            100
                                        );

                                    return;
                                }

                                const output =
                                    input
                                        .closest(
                                            '.knob-control'
                                        )
                                        .querySelector(
                                            '[data-role="knob-value"]'
                                        );

                                updateKnob(
                                    input,
                                    output,

                                    control ===
                                    'filter'
                                        ? formatFilter
                                        : formatDb
                                );
                            }
                        );

                    input.dispatchEvent(
                        new Event(
                            'input'
                        )
                    );
                }
            );


        deck.resetButton
            .addEventListener(
                'click',
                () => {
                    [
                        'gain',
                        'high',
                        'mid',
                        'low',
                        'filter',
                    ].forEach(
                        (control) => {
                            deck.controls[
                                control
                            ].value =
                                '0';

                            deck.controls[
                                control
                            ].dispatchEvent(
                                new Event(
                                    'input'
                                )
                            );
                        }
                    );

                    deck.controls
                        .volume
                        .value =
                        '0.82';

                    deck.controls
                        .volume
                        .dispatchEvent(
                            new Event(
                                'input'
                            )
                        );

                    showToast(
                        'Canal '
                        +
                        deck.key.toUpperCase()
                        +
                        ' restablecido.'
                    );
                }
            );


        /*
        |--------------------------------------------------------------------------
        | Waveform
        |--------------------------------------------------------------------------
        */

        deck.canvas
            .addEventListener(
                'click',
                (event) => {
                    if (
                        !deck.isLoaded
                        ||
                        !Number.isFinite(
                            deck.audio.duration
                        )
                    ) {
                        return;
                    }

                    const bounds =
                        deck.canvas
                            .getBoundingClientRect();

                    seekDeck(
                        deck,

                        (
                            (
                                event.clientX -
                                bounds.left
                            )
                            /
                            bounds.width
                        )
                        *
                        deck.audio.duration
                    );
                }
            );


        /*
        |--------------------------------------------------------------------------
        | Eventos <audio>
        |--------------------------------------------------------------------------
        */

        deck.audio
            .addEventListener(
                'loadedmetadata',
                () => {
                    deck.isLoaded =
                        true;

                    setControlAvailability(
                        deck,
                        true
                    );

                    setPlayingState(
                        deck,
                        false
                    );

                    deck.seekInput.max =
                        String(
                            deck.audio.duration
                        );

                    deck.meta.textContent =
                        deck.fileMeta
                        +
                        ' · '
                        +
                        formatTime(
                            deck.audio.duration
                        ).slice(
                            0,
                            -2
                        );

                    updatePerformanceAvailability();

                    showToast(
                        'Pista lista en el Deck '
                        +
                        deck.key.toUpperCase()
                        +
                        '.'
                    );
                }
            );


        deck.audio
            .addEventListener(
                'play',
                () => {
                    setPlayingState(
                        deck,
                        true
                    );
                }
            );


        deck.audio
            .addEventListener(
                'pause',
                () => {
                    setPlayingState(
                        deck,
                        false
                    );
                }
            );


        deck.audio
            .addEventListener(
                'ended',
                () => {
                    setPlayingState(
                        deck,
                        false
                    );
                }
            );


        deck.audio
            .addEventListener(
                'error',
                () => {
                    deck.isLoaded =
                        false;

                    setControlAvailability(
                        deck,
                        false
                    );

                    updatePerformanceAvailability();

                    deck.stateLabel.textContent =
                        'Error';

                    showToast(
                        'El navegador no pudo abrir esa pista.'
                    );
                }
            );


        /*
        |--------------------------------------------------------------------------
        | Drag & drop
        |--------------------------------------------------------------------------
        */

        [
            'dragenter',
            'dragover',
        ].forEach(
            (eventName) => {
                deck.dropZone
                    .addEventListener(
                        eventName,
                        (event) => {
                            event.preventDefault();

                            deck.dropZone
                                .classList
                                .add(
                                    'is-dragging'
                                );
                        }
                    );
            }
        );


        [
            'dragleave',
            'drop',
        ].forEach(
            (eventName) => {
                deck.dropZone
                    .addEventListener(
                        eventName,
                        (event) => {
                            event.preventDefault();

                            deck.dropZone
                                .classList
                                .remove(
                                    'is-dragging'
                                );
                        }
                    );
            }
        );


        deck.dropZone
            .addEventListener(
                'drop',
                (event) => {
                    loadTrack(
                        deck,
                        event
                            .dataTransfer
                            .files[0]
                    );
                }
            );


        deck.tempoInput
            .dispatchEvent(
                new Event(
                    'input'
                )
            );
    }
);


/*
|--------------------------------------------------------------------------
| Eventos del sidebar
|--------------------------------------------------------------------------
*/

musicToggle
    ?.addEventListener(
        'click',
        () => {
            setMusicOpen(
                !document.body
                    .classList
                    .contains(
                        'is-library-open'
                    )
            );
        }
    );


musicClose
    ?.addEventListener(
        'click',
        () => {
            setMusicOpen(
                false
            );
        }
    );


musicBackdrop
    ?.addEventListener(
        'click',
        () => {
            setMusicOpen(
                false
            );
        }
    );


musicSearch
    ?.addEventListener(
        'submit',
        (event) => {
            event.preventDefault();

            const query =
                musicQuery
                    .value
                    .trim();

            if (
                query.length <
                2
            ) {
                musicSearchError
                    .textContent =
                    'Escribe al menos dos caracteres para buscar.';

                musicSearchError.hidden =
                    false;

                musicQuery.focus();

                return;
            }

            musicSearchError.hidden =
                true;

            searchMusic(
                query
            );
        }
    );


musicSessionClear
    ?.addEventListener(
        'click',
        clearMusicSession
    );


document.addEventListener(
    'keydown',
    (event) => {
        if (
            event.key ===
            'Escape'
            &&
            document.body
                .classList
                .contains(
                    'is-library-open'
                )
        ) {
            setMusicOpen(
                false
            );
        }
    }
);


/*
|--------------------------------------------------------------------------
| Master
|--------------------------------------------------------------------------
*/

masterInput.addEventListener(
    'input',
    () => {
        const value =
            Number(
                masterInput.value
            );

        updateKnob(
            masterInput,
            masterOutput,

            (level) =>
                Math.round(
                    level *
                    100
                )
                +
                '%'
        );

        setAudioParam(
            masterGain?.gain,
            value
        );
    }
);


masterInput.dispatchEvent(
    new Event(
        'input'
    )
);


/*
|--------------------------------------------------------------------------
| Crossfader
|--------------------------------------------------------------------------
*/

crossfader.addEventListener(
    'input',
    updateCrossfader
);

updateCrossfader();


/*
|--------------------------------------------------------------------------
| Inicialización
|--------------------------------------------------------------------------
*/

updatePerformanceAvailability();


const resizeObserver =
    new ResizeObserver(
        () => {
            decks.forEach(
                drawWaveform
            );
        }
    );


decks.forEach(
    (deck) => {
        resizeObserver.observe(
            deck.canvas
        );
    }
);


/*
|--------------------------------------------------------------------------
| Limpieza
|--------------------------------------------------------------------------
*/

window.addEventListener(
    'beforeunload',
    () => {
        decks.forEach(
            (deck) => {
                if (
                    deck.objectUrl
                ) {
                    URL.revokeObjectURL(
                        deck.objectUrl
                    );
                }
            }
        );
    }
);


/*
|--------------------------------------------------------------------------
| Iniciar render continuo
|--------------------------------------------------------------------------
*/

animationLoop();