
const configuredOrigin = import.meta.env.VITE_S3_IMAGE_ORIGIN;

export function safeImageUrl(
    value: string | null | undefined
): string | null {
    if (!value || !configuredOrigin) return null;

    try {
        const url = new URL(value);
        const allowedOrigin = new URL(configuredOrigin).origin;
        if (
            url.protocol !== "https:" ||
            url.origin !== allowedOrigin ||
            url.username ||
            url.password
        ) {
            return null;
        }
        console.log("allowed")
        return value;
    } catch {
        return null;
    }
}