const context = cast.framework.CastReceiverContext.getInstance();
const playerManager = context.getPlayerManager();

const artwork = document.getElementById("artwork");
const background = document.getElementById("background");
const title = document.getElementById("title");
const artist = document.getElementById("artist");
const album = document.getElementById("album");
const status = document.getElementById("status");

const progressBar = document.getElementById("progress-bar");
const currentTimeText = document.getElementById("current-time");
const durationText = document.getElementById("duration");

const codec = document.getElementById("codec");
const bitDepth = document.getElementById("bit-depth");
const sampleRate = document.getElementById("sample-rate");
const qualityBadge = document.getElementById("quality-badge");
const clock = document.getElementById("clock");

function formatTime(seconds) {
    const value = Number(seconds);

    if (!Number.isFinite(value) || value < 0) {
        return "0:00";
    }

    const total = Math.floor(value);
    const minutes = Math.floor(total / 60);
    const remaining = total % 60;

    return `${minutes}:${remaining.toString().padStart(2, "0")}`;
}

function validText(...values) {
    return values.find(value =>
        typeof value === "string" && value.trim() !== ""
    );
}

function getArtworkUrl(metadata) {
    const images = metadata?.images;

    if (!Array.isArray(images) || images.length === 0) {
        return null;
    }

    const image = images[0];

    if (typeof image === "string") {
        return image;
    }

    return image?.url ?? null;
}

function showMedia(media) {
    if (!media) {
        console.log("LUMA: no se recibió MediaInformation");
        return;
    }

    console.log("LUMA MEDIA:", JSON.stringify(media));

    const metadata = media.metadata ?? {};
    const customData = media.customData ?? {};

    /*
     * Media3 puede convertir los metadatos musicales usando distintos
     * nombres según el tipo de metadato recibido por Cast.
     */
    title.textContent = validText(
        metadata.title,
        metadata.songName,
        metadata.displayTitle,
        customData.title,
        "Título desconocido"
    );

    artist.textContent = validText(
        metadata.artist,
        metadata.artistName,
        metadata.albumArtist,
        customData.artist,
        "Artista desconocido"
    );

    album.textContent = validText(
        metadata.albumName,
        metadata.albumTitle,
        customData.album,
        ""
    );

    const artworkUrl = getArtworkUrl(metadata);

    if (artworkUrl) {
        artwork.src = artworkUrl;
        artwork.style.display = "block";

        background.style.backgroundImage =
            `url("${artworkUrl}")`;
    } else {
        artwork.removeAttribute("src");
        artwork.style.display = "none";
        background.style.backgroundImage = "none";
    }

    /*
     * Si todavía no mandas customData desde Android,
     * no mostramos información inventada.
     */
    codec.textContent =
        validText(
            customData.codec,
            customData.suffix?.toUpperCase(),
            media.contentType?.includes("flac") ? "FLAC" : null,
            "AUDIO"
        );

    bitDepth.textContent =
        customData.bitDepth
            ? `${customData.bitDepth}-bit`
            : "—";

    sampleRate.textContent =
        customData.sampleRate
            ? `${Math.round(customData.sampleRate / 1000)} kHz`
            : "—";

    qualityBadge.textContent =
        validText(
            customData.quality,
            "LUMA"
        );

    if (Number.isFinite(Number(media.duration))) {
        durationText.textContent =
            formatTime(Number(media.duration));
    }
}

/*
 * Este es el cambio principal.
 *
 * Captura directamente el LOAD enviado por CastPlayer antes de que
 * el receptor empiece a reproducirlo.
 */
playerManager.setMessageInterceptor(
    cast.framework.messages.MessageType.LOAD,
    requestData => {
        console.log(
            "LUMA LOAD:",
            JSON.stringify(requestData)
        );

        showMedia(requestData.media);

        return requestData;
    }
);

playerManager.addEventListener(
    cast.framework.events.EventType.MEDIA_INFORMATION_CHANGED,
    () => {
        showMedia(
            playerManager.getMediaInformation()
        );
    }
);

playerManager.addEventListener(
    cast.framework.events.EventType.PLAYER_LOAD_COMPLETE,
    () => {
        showMedia(
            playerManager.getMediaInformation()
        );

        status.textContent = "REPRODUCIENDO";
        document.body.classList.add("playing");
    }
);

playerManager.addEventListener(
    cast.framework.events.EventType.PLAYING,
    () => {
        showMedia(
            playerManager.getMediaInformation()
        );

        status.textContent = "REPRODUCIENDO";
        document.body.classList.add("playing");
    }
);

playerManager.addEventListener(
    cast.framework.events.EventType.PAUSE,
    () => {
        status.textContent = "EN PAUSA";
        document.body.classList.remove("playing");
    }
);

playerManager.addEventListener(
    cast.framework.events.EventType.ERROR,
    event => {
        console.error("LUMA CAST ERROR:", event);
        status.textContent = "ERROR";
    }
);

setInterval(() => {
    const current =
        Number(playerManager.getCurrentTimeSec()) || 0;

    const duration =
        Number(playerManager.getDurationSec()) || 0;

    currentTimeText.textContent =
        formatTime(current);

    durationText.textContent =
        formatTime(duration);

    const percentage =
        duration > 0
            ? Math.min(
                100,
                Math.max(0, current / duration * 100)
            )
            : 0;

    progressBar.style.width =
        `${percentage}%`;
}, 500);

function updateClock() {
    if (!clock) return;

    clock.textContent =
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

context.start();