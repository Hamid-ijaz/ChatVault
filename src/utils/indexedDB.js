
const DB_NAME = 'ChatVaultDB';
const DB_VERSION = 1;
const STORE_NAME = 'sessions';

export const initDB = () => {
    return new Promise((resolve, reject) => {
        const request = indexedDB.open(DB_NAME, DB_VERSION);

        request.onerror = (event) => {
            console.error('IndexedDB error:', event.target.error);
            reject('Failed to open database');
        };

        request.onupgradeneeded = (event) => {
            const db = event.target.result;
            if (!db.objectStoreNames.contains(STORE_NAME)) {
                db.createObjectStore(STORE_NAME, { keyPath: 'id' });
            }
        };

        request.onsuccess = (event) => {
            resolve(event.target.result);
        };
    });
};

export const saveChatSession = async (data) => {
    try {
        const db = await initDB();
        return new Promise((resolve, reject) => {
            const transaction = db.transaction([STORE_NAME], 'readwrite');
            const store = transaction.objectStore(STORE_NAME);

            // We use a fixed ID 'current_session' since we only store one active session for now
            const request = store.put({ ...data, id: 'current_session', timestamp: Date.now() });

            request.onsuccess = () => resolve(true);
            request.onerror = () => reject('Failed to save session');
        });
    } catch (error) {
        console.error('Save session error:', error);
        return false;
    }
};

export const getChatSession = async () => {
    try {
        const db = await initDB();
        return new Promise((resolve, reject) => {
            const transaction = db.transaction([STORE_NAME], 'readonly');
            const store = transaction.objectStore(STORE_NAME);
            const request = store.get('current_session');

            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject('Failed to load session');
        });
    } catch (error) {
        console.error('Get session error:', error);
        return null;
    }
};

export const clearChatSession = async () => {
    try {
        const db = await initDB();
        return new Promise((resolve, reject) => {
            const transaction = db.transaction([STORE_NAME], 'readwrite');
            const store = transaction.objectStore(STORE_NAME);
            const request = store.delete('current_session');

            request.onsuccess = () => resolve(true);
            request.onerror = () => reject('Failed to clear session');
        });
    } catch (error) {
        console.error('Clear session error:', error);
        return false;
    }
};
