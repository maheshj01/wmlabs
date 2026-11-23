/** Three Bucks' store listings. A store that is null shows as "coming soon"
 *  on the page; with both null the page shows only "Coming soon". */
export const PLAY_URL: string | null = "https://play.google.com/store/apps/details?id=com.wml.threebucks";
export const APP_STORE_URL: string | null = null;

export const isPublished = () => PLAY_URL !== null || APP_STORE_URL !== null;
