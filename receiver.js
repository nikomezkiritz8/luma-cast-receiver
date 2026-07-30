const context = cast.framework.CastReceiverContext.getInstance();
const playerManager = context.getPlayerManager();

const artworkElement = document.getElementById("artwork");
const backgroundElement = document.getElementById("background");
const titleElement = document.getElementById("title");
const artistElement = document.getElementById("artist");
const albumElement = document.getElementById("album");
const statusElement = document.getElementById("status");
const progressElement = document.getElementById("progress-bar");
const currentTimeElement = document.getElementById("current-time");
const durationElement = document.getElementById("duration");
const clockElement = document.getElementById("clock");

function formatTime(seconds) {
    if (!Number.isFinite(seconds) || seconds < 0) {
        return "0:00";
    }

    const total = Math.floor(seconds);
    const minutes = Math.floor(total / 60);
    const remainingSeconds = total % 60;

    return `${minutes}:${remainingSeconds
        .toString()
        .padStart(2, "0")}`;
}

function getArtwork(metadata) {
    const images = metadata?.images;

    if (!Array.isArray(images) || images.length === 0) {
        return null;
    }

    return images[0]?.url ?? null;
}

function updateMetadata(mediaInformation) {
    const metadata = mediaInformation?.metadata ?? {};

    titleElement.textContent =
        metadata.title ||
        "Título desconocido";

    artistElement.textContent =
        metadata.artist ||
        metadata.albumArtist ||
        "Artista desconocido";

    albumElement.textContent =
        metadata.albumName ||
        "";

    const artworkUrl = getArtwork(metadata);

    if (artworkUrl) {
        artworkElement.src = artworkUrl;

        backgroundElement.style.backgroundImage =
            `url("${artworkUrl}")`;
    } else {
        artworkElement.removeAttribute("src");
        backgroundElement.style.backgroundImage = "none";
    }

    const customData = mediaInformation?.customData ?? {};

    document.getElementById("codec").textContent =
        customData.codec || "AUDIO";

    document.getElementById("bit-depth").textContent =
        customData.bitDepth
            ? `${customData.bitDepth}-bit`
            : "LUMA";

    document.getElementById("sample-rate").textContent =
        customData.sampleRate
            ? `${Math.round(customData.sampleRate / 1000)} kHz`
            : "HI-RES";

    document.getElementById("quality-badge").textContent =
        customData.quality || "LUMA";
}

playerManager.addEventListener(
    cast.framework.events.EventType.MEDIA_STATUS,
    event => {
        updateMetadata(event.mediaStatus?.media);
    }
);

playerManager.addEventListener(
    cast.framework.events.EventType.PLAYER_LOAD_COMPLETE,
    event => {
        updateMetadata(event.media);

        document.body.classList.add("playing");
    }
);

playerManager.addEventListener(
    cast.framework.events.EventType.PLAYING,
    () => {
        statusElement.textContent = "REPRODUCIENDO";
        document.body.classList.add("playing");
    }
);

playerManager.addEventListener(
    cast.framework.events.EventType.PAUSE,
    () => {
        statusElement.textContent = "EN PAUSA";
        document.body.classList.remove("playing");
    }
);

playerManager.addEventListener(
    cast.framework.events.EventType.STOPPED,
    () => {
        statusElement.textContent = "DETENIDO";
        document.body.classList.remove("playing");
    }
);

setInterval(() => {
    const playerState = playerManager.getPlayerState();
    const currentTime = playerManager.getCurrentTimeSec() || 0;
    const duration = playerManager.getDurationSec() || 0;

    currentTimeElement.textContent = formatTime(currentTime);
    durationElement.textContent = formatTime(duration);

    const percentage =
        duration > 0
            ? Math.min(100, (currentTime / duration) * 100)
            : 0;

    progressElement.style.width = `${percentage}%`;

    if (
        playerState ===
        cast.framework.messages.PlayerState.PLAYING
    ) {
        statusElement.textContent = "REPRODUCIENDO";
    }
}, 500);

setInterval(() => {
    clockElement.textContent =
        new Intl.DateTimeFormat(
            "es-ES",
            {
                hour: "2-digit",
                minute: "2-digit"
            }
        ).format(new Date());
}, 1000);

context.start({
    disableIdleTimeout: false
});
