const DB_NAME = 'LinkManagerDB';
const DB_VERSION = 1;

let db = null;

const initDB = () => {
    return new Promise((resolve, reject) => {
        const request = indexedDB.open(DB_NAME, DB_VERSION);

        request.onerror = () => {
            reject(request.error);
        };

        request.onsuccess = () => {
            db = request.result;
            resolve(db);
        };

        request.onupgradeneeded = (event) => {
            const database = event.target.result;

            if (!database.objectStoreNames.contains('items')) {
                const itemsStore = database.createObjectStore('items', { keyPath: 'id', autoIncrement: true });
                itemsStore.createIndex('type', 'type', { unique: false });
                itemsStore.createIndex('folderId', 'folderId', { unique: false });
                itemsStore.createIndex('createdAt', 'createdAt', { unique: false });
            }

            if (!database.objectStoreNames.contains('folders')) {
                const foldersStore = database.createObjectStore('folders', { keyPath: 'id', autoIncrement: true });
                foldersStore.createIndex('parentId', 'parentId', { unique: false });
                foldersStore.createIndex('name', 'name', { unique: false });
            }

            if (!database.objectStoreNames.contains('tags')) {
                const tagsStore = database.createObjectStore('tags', { keyPath: 'id', autoIncrement: true });
                tagsStore.createIndex('name', 'name', { unique: true });
            }
        };
    });
};

const addItem = async (item) => {
    return new Promise((resolve, reject) => {
        const transaction = db.transaction(['items'], 'readwrite');
        const store = transaction.objectStore('items');
        const itemData = {
            ...item,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };
        const request = store.add(itemData);

        request.onsuccess = () => {
            resolve({ ...itemData, id: request.result });
        };

        request.onerror = () => {
            reject(request.error);
        };
    });
};

const updateItem = async (id, updates) => {
    return new Promise((resolve, reject) => {
        const transaction = db.transaction(['items'], 'readwrite');
        const store = transaction.objectStore('items');
        const getRequest = store.get(id);

        getRequest.onsuccess = () => {
            const item = getRequest.result;
            if (!item) {
                reject(new Error('Item not found'));
                return;
            }

            const updatedItem = {
                ...item,
                ...updates,
                updatedAt: new Date().toISOString()
            };

            const putRequest = store.put(updatedItem);
            putRequest.onsuccess = () => {
                resolve(updatedItem);
            };
            putRequest.onerror = () => {
                reject(putRequest.error);
            };
        };

        getRequest.onerror = () => {
            reject(getRequest.error);
        };
    });
};

const deleteItem = async (id) => {
    return new Promise((resolve, reject) => {
        const transaction = db.transaction(['items'], 'readwrite');
        const store = transaction.objectStore('items');
        const request = store.delete(id);

        request.onsuccess = () => {
            resolve();
        };

        request.onerror = () => {
            reject(request.error);
        };
    });
};

const getItem = async (id) => {
    return new Promise((resolve, reject) => {
        const transaction = db.transaction(['items'], 'readonly');
        const store = transaction.objectStore('items');
        const request = store.get(id);

        request.onsuccess = () => {
            resolve(request.result);
        };

        request.onerror = () => {
            reject(request.error);
        };
    });
};

const getAllItems = async () => {
    return new Promise((resolve, reject) => {
        const transaction = db.transaction(['items'], 'readonly');
        const store = transaction.objectStore('items');
        const request = store.getAll();

        request.onsuccess = () => {
            resolve(request.result || []);
        };

        request.onerror = () => {
            reject(request.error);
        };
    });
};

const getItemsByFolder = async (folderId) => {
    const allItems = await getAllItems();
    if (folderId === 'all' || !folderId) {
        return allItems;
    }
    return allItems.filter(item => item.folderId === folderId);
};

const searchItems = async (query) => {
    const allItems = await getAllItems();
    const lowerQuery = query.toLowerCase();
    return allItems.filter(item => {
        return (
            (item.title && item.title.toLowerCase().includes(lowerQuery)) ||
            (item.description && item.description.toLowerCase().includes(lowerQuery)) ||
            (item.url && item.url.toLowerCase().includes(lowerQuery)) ||
            (item.tags && item.tags.some(tag => tag.toLowerCase().includes(lowerQuery)))
        );
    });
};

const addFolder = async (folder) => {
    return new Promise((resolve, reject) => {
        const transaction = db.transaction(['folders'], 'readwrite');
        const store = transaction.objectStore('folders');
        const folderData = {
            ...folder,
            createdAt: new Date().toISOString()
        };
        const request = store.add(folderData);

        request.onsuccess = () => {
            resolve({ ...folderData, id: request.result });
        };

        request.onerror = () => {
            reject(request.error);
        };
    });
};

const updateFolder = async (id, updates) => {
    return new Promise((resolve, reject) => {
        const transaction = db.transaction(['folders'], 'readwrite');
        const store = transaction.objectStore('folders');
        const getRequest = store.get(id);

        getRequest.onsuccess = () => {
            const folder = getRequest.result;
            if (!folder) {
                reject(new Error('Folder not found'));
                return;
            }

            const updatedFolder = {
                ...folder,
                ...updates
            };

            const putRequest = store.put(updatedFolder);
            putRequest.onsuccess = () => {
                resolve(updatedFolder);
            };
            putRequest.onerror = () => {
                reject(putRequest.error);
            };
        };

        getRequest.onerror = () => {
            reject(getRequest.error);
        };
    });
};

const deleteFolder = async (id) => {
    return new Promise((resolve, reject) => {
        const transaction = db.transaction(['folders'], 'readwrite');
        const store = transaction.objectStore('folders');
        const request = store.delete(id);

        request.onsuccess = () => {
            resolve();
        };

        request.onerror = () => {
            reject(request.error);
        };
    });
};

const getAllFolders = async () => {
    return new Promise((resolve, reject) => {
        const transaction = db.transaction(['folders'], 'readonly');
        const store = transaction.objectStore('folders');
        const request = store.getAll();

        request.onsuccess = () => {
            resolve(request.result || []);
        };

        request.onerror = () => {
            reject(request.error);
        };
    });
};

const addTag = async (tag) => {
    return new Promise((resolve, reject) => {
        const transaction = db.transaction(['tags'], 'readwrite');
        const store = transaction.objectStore('tags');
        const tagData = {
            ...tag,
            createdAt: new Date().toISOString()
        };
        const request = store.add(tagData);

        request.onsuccess = () => {
            resolve({ ...tagData, id: request.result });
        };

        request.onerror = () => {
            reject(request.error);
        };
    });
};

const deleteTag = async (id) => {
    return new Promise((resolve, reject) => {
        const transaction = db.transaction(['tags'], 'readwrite');
        const store = transaction.objectStore('tags');
        const request = store.delete(id);

        request.onsuccess = () => {
            resolve();
        };

        request.onerror = () => {
            reject(request.error);
        };
    });
};

const getAllTags = async () => {
    return new Promise((resolve, reject) => {
        const transaction = db.transaction(['tags'], 'readonly');
        const store = transaction.objectStore('tags');
        const request = store.getAll();

        request.onsuccess = () => {
            resolve(request.result || []);
        };

        request.onerror = () => {
            reject(request.error);
        };
    });
};

const exportData = async () => {
    const items = await getAllItems();
    const folders = await getAllFolders();
    const tags = await getAllTags();

    return {
        version: 1,
        exportedAt: new Date().toISOString(),
        data: {
            items,
            folders,
            tags
        }
    };
};

const importData = async (jsonData) => {
    try {
        const data = typeof jsonData === 'string' ? JSON.parse(jsonData) : jsonData;

        if (!data.data) {
            throw new Error('Invalid data format');
        }

        const { items = [], folders = [], tags = [] } = data.data;

        const transaction = db.transaction(['items', 'folders', 'tags'], 'readwrite');

        const itemsStore = transaction.objectStore('items');
        const foldersStore = transaction.objectStore('folders');
        const tagsStore = transaction.objectStore('tags');

        await new Promise((resolve, reject) => {
            const clearItems = itemsStore.clear();
            const clearFolders = foldersStore.clear();
            const clearTags = tagsStore.clear();

            let completed = 0;
            const checkComplete = () => {
                completed++;
                if (completed === 3) {
                    items.forEach(item => {
                        delete item.id;
                        itemsStore.add(item);
                    });
                    folders.forEach(folder => {
                        delete folder.id;
                        foldersStore.add(folder);
                    });
                    tags.forEach(tag => {
                        delete tag.id;
                        tagsStore.add(tag);
                    });
                    resolve();
                }
            };

            clearItems.onsuccess = checkComplete;
            clearFolders.onsuccess = checkComplete;
            clearTags.onsuccess = checkComplete;

            clearItems.onerror = () => reject(clearItems.error);
            clearFolders.onerror = () => reject(clearFolders.error);
            clearTags.onerror = () => reject(clearTags.error);
        });

        return true;
    } catch (error) {
        throw error;
    }
};

const getItemCountByFolder = async (folderId) => {
    const items = await getAllItems();
    if (folderId === 'all') {
        return items.length;
    }
    return items.filter(item => item.folderId === folderId).length;
};

window.DB = {
    init: initDB,
    items: {
        add: addItem,
        update: updateItem,
        delete: deleteItem,
        get: getItem,
        getAll: getAllItems,
        getByFolder: getItemsByFolder,
        search: searchItems
    },
    folders: {
        add: addFolder,
        update: updateFolder,
        delete: deleteFolder,
        getAll: getAllFolders
    },
    tags: {
        add: addTag,
        delete: deleteTag,
        getAll: getAllTags
    },
    export: exportData,
    import: importData,
    getItemCountByFolder
};
