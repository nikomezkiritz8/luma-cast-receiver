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

const codecElement = document.getElementById("codec");
const bitDepthElement = document.getElementById("bit-depth");
const sampleRateElement = document.getElementById("sample-rate");
const qualityBadgeElement = document.getElementById("quality-badge");

function formatTime(seconds) {
    const value = Number(seconds);

    if (!Number.isFinite(value) || value < 0) {
        return "0:00";
    }

    const total = Math.floor(value);
    const minutes = Math.floor(total / 60);
    const remainingSeconds = total % 60;

    return `${minutes}:${remainingSeconds
        .toString()
        .padStart(2, "0")}`;
}

function firstNonEmpty(...values) {
    return values.find(value => {
        return typeof value === "string" && value.trim().length > 0;
    });
}

function getArtworkUrl(metadata) {
    const images = metadata?.images;

    if (!Array.isArray(images) || images.length === 0) {
        return null;
    }

    const firstImage = images[0];

    if (typeof firstImage === "string") {
        return firstImage;
    }

    return firstImage?.url ?? null;
}

function updateMetadata(mediaInformation) {
    if (!mediaInformation) {
        return;
    }

    const metadata = mediaInformation.metadata ?? {};
    const customData = mediaInformation.customData ?? {};

    const title = firstNonEmpty(
        metadata.title,
        metadata.displayTitle,
        customData.title,
        "LUMA"
    );

    const artist = firstNonEmpty(
        metadata.artist,
        metadata.albumArtist,
        customData.artist,
        "Tu música"
    );

    const album = firstNonEmpty(
        metadata.albumName,
        metadata.albumTitle,
        customData.album,
        ""
    );

    titleElement.textContent = title;
    artistElement.textContent = artist;
    albumElement.textContent = album;

    const artworkUrl = getArtworkUrl(metadata);

    if (artworkUrl) {
        artworkElement.src = artworkUrl;
        artworkElement.style.display = "block";

        backgroundElement.style.backgroundImage =
            `url("${artworkUrl}")`;
    } else {
        artworkElement.removeAttribute("src");
        artworkElement.style.display = "none";
        backgroundElement.style.backgroundImage = "none";
    }

    codecElement.textContent =
        customData.codec ??
        customData.suffix?.toUpperCase() ??
        "AUDIO";

    bitDepthElement.textContent =
        customData.bitDepth
            ? `${customData.bitDepth}-bit`
            : "LUMA";

    sampleRateElement.textContent =
        customData.sampleRate
            ? `${Math.round(customData.sampleRate / 1000)} kHz`
            : "MUSIC";

    qualityBadgeElement.textContent =
        customData.quality ??
        "LUMA";
}

function updateFromPlayerManager() {
    const mediaInformation =
        playerManager.getMediaInformation();

    updateMetadata(mediaInformation);
}

playerManager.addEventListener(
    cast.framework.events.EventType.PLAYER_LOADING,
    event => {
        updateMetadata(event.media);
        statusElement.textContent = "CARGANDO";
    }
);

playerManager.addEventListener(
    cast.framework.events.EventType.PLAYER_LOAD_COMPLETE,
    event => {
        updateMetadata(event.media);
        updateFromPlayerManager();

        statusElement.textContent = "REPRODUCIENDO";
        document.body.classList.add("playing");
    }
);

playerManager.addEventListener(
    cast.framework.events.EventType.MEDIA_INFORMATION_CHANGED,
    event => {
        updateMetadata(event.media);
        updateFromPlayerManager();
    }
);

playerManager.addEventListener(
    cast.framework.events.EventType.MEDIA_STATUS,
    event => {
        const media =
            event.mediaStatus?.media ??
            playerManager.getMediaInformation();

        updateMetadata(media);
    }
);

playerManager.addEventListener(
    cast.framework.events.EventType.PLAYING,
    () => {
        updateFromPlayerManager();

        statusElement.textContent = "REPRODUCIENDO";
        document.body.classList.add("playing");
    }
);

playerManager.addEventListener(
    cast.framework.events.EventType.PAUSE,
    () => {
        updateFromPlayerManager();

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

playerManager.addEventListener(
    cast.framework.events.EventType.ERROR,
    event => {
        console.error("Error de reproducción Cast:", event);

        statusElement.textContent = "ERROR DE REPRODUCCIÓN";
    }
);

setInterval(() => {
    const currentTime =
        Number(playerManager.getCurrentTimeSec()) || 0;

    const duration =
        Number(playerManager.getDurationSec()) || 0;

    currentTimeElement.textContent =
        formatTime(currentTime);

    durationElement.textContent =
        formatTime(duration);

    const percentage =
        duration > 0
            ? Math.min(
                100,
                Math.max(
                    0,
                    currentTime / duration * 100
                )
            )
            : 0;

    progressElement.style.width =
        `${percentage}%`;
}, 500);

function updateClock() {
    clockElement.textContent =
        new Intl.DateTimeFormat(
            "es-ES",
            {
                hour: "2-digit",
                minute: "2-digit"
            }
        ).format(new Date());
}

updateClock();
setInterval(updateClock, 1000);

context.start({
    disableIdleTimeout: false
});
