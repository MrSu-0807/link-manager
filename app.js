let currentFolderId = 'all';
let currentTagFilter = null;
let currentView = 'grid';
let editingItemId = null;
let editingFolderId = null;

const typeIcons = {
    wechat: '💬',
    xiaohongshu: '📕',
    other: '🔗',
    document: '📄'
};

const typeNames = {
    wechat: '微信文章',
    xiaohongshu: '小红书',
    other: '其他链接',
    document: '文档'
};

const showToast = (message, type = 'success') => {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.className = `toast show ${type}`;
    setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
};

const getTypeFromUrl = (url) => {
    if (url.includes('mp.weixin.qq.com') || url.includes('weixin.qq.com')) {
        return 'wechat';
    }
    if (url.includes('xiaohongshu.com') || url.includes('xhslink.com')) {
        return 'xiaohongshu';
    }
    return 'other';
};

const renderFolders = async () => {
    const folders = await DB.folders.getAll();
    const folderList = document.getElementById('folderList');
    const linkFolderSelect = document.getElementById('linkFolder');
    const parentFolderSelect = document.getElementById('parentFolder');

    const allCount = await DB.getItemCountByFolder('all');
    document.getElementById('allCount').textContent = allCount;

    const folderItems = folders.map(folder => `
        <div class="folder-item ${currentFolderId === folder.id ? 'active' : ''}" 
             data-folder-id="${folder.id}">
            <span class="folder-icon">📁</span>
            <span class="folder-name">${escapeHtml(folder.name)}</span>
            <span class="folder-count">${folder.itemCount || 0}</span>
        </div>
    `).join('');

    folderList.innerHTML = `
        <div class="folder-item ${currentFolderId === 'all' ? 'active' : ''}" data-folder-id="all">
            <span class="folder-icon">📂</span>
            <span class="folder-name">全部内容</span>
            <span class="folder-count" id="allCount">${allCount}</span>
        </div>
        ${folderItems}
    `;

    const folderOptions = folders.map(folder => 
        `<option value="${folder.id}">${escapeHtml(folder.name)}</option>`
    ).join('');

    linkFolderSelect.innerHTML = `<option value="">无文件夹</option>${folderOptions}`;
    parentFolderSelect.innerHTML = `<option value="">无（顶级文件夹）</option>${folderOptions}`;

    updateFolderCounts();
};

const updateFolderCounts = async () => {
    const folders = await DB.folders.getAll();
    const allItems = await DB.items.getAll();

    folders.forEach(folder => {
        const count = allItems.filter(item => item.folderId === folder.id).length;
        const folderEl = document.querySelector(`[data-folder-id="${folder.id}"] .folder-count`);
        if (folderEl) {
            folderEl.textContent = count;
        }
    });
};

const renderTags = async () => {
    const tags = await DB.tags.getAll();
    const tagList = document.getElementById('tagList');

    if (tags.length === 0) {
        tagList.innerHTML = '<span style="color: rgba(255,255,255,0.5); font-size: 0.85rem;">暂无标签</span>';
        return;
    }

    tagList.innerHTML = tags.map(tag => `
        <div class="tag-item ${currentTagFilter === tag.id ? 'active' : ''}" 
             data-tag-id="${tag.id}" 
             style="background: ${tag.color}">
            <span>${escapeHtml(tag.name)}</span>
            <span class="tag-delete" data-tag-id="${tag.id}">×</span>
        </div>
    `).join('');
};

const renderItems = async () => {
    let items;

    if (currentTagFilter) {
        const allItems = await DB.items.getAll();
        const tag = (await DB.tags.getAll()).find(t => t.id === currentTagFilter);
        if (tag) {
            items = allItems.filter(item => item.tags && item.tags.includes(tag.name));
        } else {
            items = allItems;
        }
    } else {
        items = await DB.items.getByFolder(currentFolderId);
    }

    const searchQuery = document.getElementById('searchInput').value.trim();
    if (searchQuery) {
        items = await DB.items.search(searchQuery);
    }

    const emptyState = document.getElementById('emptyState');
    const itemsGrid = document.getElementById('itemsGrid');

    if (items.length === 0) {
        emptyState.style.display = 'flex';
        itemsGrid.innerHTML = '';
        return;
    }

    emptyState.style.display = 'none';

    items.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    itemsGrid.innerHTML = items.map(item => renderItemCard(item)).join('');

    if (currentView === 'list') {
        itemsGrid.classList.add('list-view');
    } else {
        itemsGrid.classList.remove('list-view');
    }
};

const renderItemCard = (item) => {
    const coverHtml = item.cover 
        ? `<img src="${escapeHtml(item.cover)}" alt="封面" onerror="this.parentElement.innerHTML='<span class=\'type-icon\'>${typeIcons[item.type] || '🔗'}</span>'">`
        : `<span class="type-icon">${typeIcons[item.type] || '🔗'}</span>`;

    const tagsHtml = item.tags && item.tags.length > 0
        ? item.tags.map(tag => `<span class="item-tag" style="background: #6c757d">${escapeHtml(tag)}</span>`).join('')
        : '';

    const date = new Date(item.createdAt).toLocaleDateString('zh-CN');

    return `
        <div class="item-card" data-item-id="${item.id}">
            <div class="item-cover">
                ${coverHtml}
            </div>
            <div class="item-actions">
                <button class="item-action-btn" data-action="open" title="打开链接">🔗</button>
                <button class="item-action-btn" data-action="edit" title="编辑">✏️</button>
                <button class="item-action-btn" data-action="delete" title="删除">🗑️</button>
            </div>
            <div class="item-content">
                <span class="item-type ${item.type}">${typeNames[item.type] || '链接'}</span>
                <h3 class="item-title">${escapeHtml(item.title)}</h3>
                ${item.description ? `<p class="item-desc">${escapeHtml(item.description)}</p>` : ''}
                ${tagsHtml ? `<div class="item-tags">${tagsHtml}</div>` : ''}
                <div class="item-meta">
                    <span>${date}</span>
                </div>
            </div>
        </div>
    `;
};

const escapeHtml = (text) => {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
};

const openModal = (modalId) => {
    document.getElementById(modalId).classList.add('show');
};

const closeModal = (modalId) => {
    document.getElementById(modalId).classList.remove('show');
};

const resetLinkForm = () => {
    document.getElementById('linkForm').reset();
    document.getElementById('modalTitle').textContent = '添加链接';
    editingItemId = null;
};

const resetFolderForm = () => {
    document.getElementById('folderForm').reset();
    document.getElementById('folderModalTitle').textContent = '新建文件夹';
    editingFolderId = null;
};

const handleAddLink = () => {
    resetLinkForm();
    openModal('linkModal');
};

const handleEditItem = async (itemId) => {
    const item = await DB.items.get(itemId);
    if (!item) return;

    editingItemId = itemId;
    document.getElementById('modalTitle').textContent = '编辑链接';
    document.getElementById('linkUrl').value = item.url || '';
    document.getElementById('linkTitle').value = item.title || '';
    document.getElementById('linkDesc').value = item.description || '';
    document.getElementById('linkCover').value = item.cover || '';
    document.getElementById('linkType').value = item.type || 'other';
    document.getElementById('linkFolder').value = item.folderId || '';
    document.getElementById('linkTags').value = item.tags ? item.tags.join(', ') : '';

    openModal('linkModal');
};

const handleSaveLink = async (e) => {
    e.preventDefault();

    const url = document.getElementById('linkUrl').value.trim();
    const title = document.getElementById('linkTitle').value.trim();
    const description = document.getElementById('linkDesc').value.trim();
    const cover = document.getElementById('linkCover').value.trim();
    const type = document.getElementById('linkType').value;
    const folderId = document.getElementById('linkFolder').value;
    const tagsInput = document.getElementById('linkTags').value.trim();

    const tags = tagsInput 
        ? tagsInput.split(',').map(t => t.trim()).filter(t => t)
        : [];

    const itemData = {
        url,
        title,
        description,
        cover,
        type,
        folderId: folderId ? parseInt(folderId) : null,
        tags
    };

    try {
        if (editingItemId) {
            await DB.items.update(editingItemId, itemData);
            showToast('链接已更新');
        } else {
            await DB.items.add(itemData);
            showToast('链接已添加');
        }

        closeModal('linkModal');
        resetLinkForm();
        renderItems();
        updateFolderCounts();
    } catch (error) {
        showToast('保存失败: ' + error.message, 'error');
    }
};

const handleDeleteItem = async (itemId) => {
    if (!confirm('确定要删除这个项目吗？')) return;

    try {
        await DB.items.delete(itemId);
        showToast('已删除');
        renderItems();
        updateFolderCounts();
    } catch (error) {
        showToast('删除失败: ' + error.message, 'error');
    }
};

const handleAddFolder = () => {
    resetFolderForm();
    openModal('folderModal');
};

const handleSaveFolder = async (e) => {
    e.preventDefault();

    const name = document.getElementById('folderName').value.trim();
    const parentId = document.getElementById('parentFolder').value;

    if (!name) {
        showToast('请输入文件夹名称', 'error');
        return;
    }

    try {
        if (editingFolderId) {
            await DB.folders.update(editingFolderId, { name, parentId: parentId ? parseInt(parentId) : null });
            showToast('文件夹已更新');
        } else {
            await DB.folders.add({ name, parentId: parentId ? parseInt(parentId) : null });
            showToast('文件夹已创建');
        }

        closeModal('folderModal');
        resetFolderForm();
        renderFolders();
    } catch (error) {
        showToast('保存失败: ' + error.message, 'error');
    }
};

const handleDeleteFolder = async (folderId) => {
    if (!confirm('确定要删除这个文件夹吗？文件夹内的内容不会被删除。')) return;

    try {
        await DB.folders.delete(folderId);
        showToast('文件夹已删除');
        if (currentFolderId === folderId) {
            currentFolderId = 'all';
        }
        renderFolders();
        renderItems();
    } catch (error) {
        showToast('删除失败: ' + error.message, 'error');
    }
};

const handleAddTag = () => {
    document.getElementById('tagForm').reset();
    openModal('tagModal');
};

const handleSaveTag = async (e) => {
    e.preventDefault();

    const name = document.getElementById('tagName').value.trim();
    const color = document.querySelector('input[name="tagColor"]:checked').value;

    if (!name) {
        showToast('请输入标签名称', 'error');
        return;
    }

    try {
        await DB.tags.add({ name, color });
        showToast('标签已创建');
        closeModal('tagModal');
        renderTags();
    } catch (error) {
        showToast('创建失败: ' + error.message, 'error');
    }
};

const handleDeleteTag = async (tagId) => {
    if (!confirm('确定要删除这个标签吗？')) return;

    try {
        await DB.tags.delete(tagId);
        showToast('标签已删除');
        if (currentTagFilter === tagId) {
            currentTagFilter = null;
        }
        renderTags();
        renderItems();
    } catch (error) {
        showToast('删除失败: ' + error.message, 'error');
    }
};

const handleExport = async () => {
    try {
        const data = await DB.export();
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `link-manager-backup-${new Date().toISOString().split('T')[0]}.json`;
        a.click();
        URL.revokeObjectURL(url);
        showToast('数据已导出');
    } catch (error) {
        showToast('导出失败: ' + error.message, 'error');
    }
};

const handleImport = async (file) => {
    try {
        const reader = new FileReader();
        reader.onload = async (e) => {
            try {
                await DB.import(e.target.result);
                showToast('数据已导入');
                renderFolders();
                renderTags();
                renderItems();
            } catch (error) {
                showToast('导入失败: ' + error.message, 'error');
            }
        };
        reader.readAsText(file);
    } catch (error) {
        showToast('读取文件失败', 'error');
    }
};

const handleFileUpload = async (file) => {
    const reader = new FileReader();
    reader.onload = async (e) => {
        try {
            const itemData = {
                title: file.name,
                type: 'document',
                fileData: e.target.result,
                fileName: file.name,
                fileSize: file.size,
                fileType: file.type,
                folderId: currentFolderId === 'all' ? null : currentFolderId,
                tags: []
            };

            await DB.items.add(itemData);
            showToast('文档已上传');
            renderItems();
            updateFolderCounts();
        } catch (error) {
            showToast('上传失败: ' + error.message, 'error');
        }
    };
    reader.readAsDataURL(file);
};

const initEventListeners = () => {
    document.getElementById('addLinkBtn').addEventListener('click', handleAddLink);
    document.getElementById('addDocBtn').addEventListener('click', () => {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = '.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.png,.jpg,.jpeg,.gif';
        input.onchange = (e) => {
            if (e.target.files[0]) {
                handleFileUpload(e.target.files[0]);
            }
        };
        input.click();
    });

    document.getElementById('addFolderBtn').addEventListener('click', handleAddFolder);
    document.getElementById('addTagBtn').addEventListener('click', handleAddTag);

    document.getElementById('closeModal').addEventListener('click', () => closeModal('linkModal'));
    document.getElementById('cancelBtn').addEventListener('click', () => closeModal('linkModal'));
    document.getElementById('linkForm').addEventListener('submit', handleSaveLink);

    document.getElementById('closeFolderModal').addEventListener('click', () => closeModal('folderModal'));
    document.getElementById('cancelFolderBtn').addEventListener('click', () => closeModal('folderModal'));
    document.getElementById('folderForm').addEventListener('submit', handleSaveFolder);

    document.getElementById('closeTagModal').addEventListener('click', () => closeModal('tagModal'));
    document.getElementById('cancelTagBtn').addEventListener('click', () => closeModal('tagModal'));
    document.getElementById('tagForm').addEventListener('submit', handleSaveTag);

    document.getElementById('folderList').addEventListener('click', (e) => {
        const folderItem = e.target.closest('.folder-item');
        if (folderItem) {
            const folderId = folderItem.dataset.folderId;
            currentFolderId = folderId;
            currentTagFilter = null;

            document.querySelectorAll('.folder-item').forEach(item => item.classList.remove('active'));
            folderItem.classList.add('active');

            const breadcrumb = document.getElementById('breadcrumb');
            if (folderId === 'all') {
                breadcrumb.innerHTML = '<span>全部内容</span>';
            } else {
                breadcrumb.innerHTML = `<span>${folderItem.querySelector('.folder-name').textContent}</span>`;
            }

            renderItems();
        }
    });

    document.getElementById('folderList').addEventListener('contextmenu', (e) => {
        const folderItem = e.target.closest('.folder-item');
        if (folderItem && folderItem.dataset.folderId !== 'all') {
            e.preventDefault();
            const contextMenu = document.getElementById('contextMenu');
            contextMenu.style.left = e.pageX + 'px';
            contextMenu.style.top = e.pageY + 'px';
            contextMenu.classList.add('show');
            contextMenu.dataset.targetId = folderItem.dataset.folderId;
            contextMenu.dataset.targetType = 'folder';
        }
    });

    document.getElementById('tagList').addEventListener('click', (e) => {
        const tagDelete = e.target.closest('.tag-delete');
        if (tagDelete) {
            handleDeleteTag(parseInt(tagDelete.dataset.tagId));
            return;
        }

        const tagItem = e.target.closest('.tag-item');
        if (tagItem) {
            const tagId = parseInt(tagItem.dataset.tagId);
            if (currentTagFilter === tagId) {
                currentTagFilter = null;
            } else {
                currentTagFilter = tagId;
            }
            renderTags();
            renderItems();
        }
    });

    document.getElementById('itemsGrid').addEventListener('click', (e) => {
        const actionBtn = e.target.closest('.item-action-btn');
        if (actionBtn) {
            const card = actionBtn.closest('.item-card');
            const itemId = parseInt(card.dataset.itemId);
            const action = actionBtn.dataset.action;

            if (action === 'open') {
                const item = DB.items.get(itemId).then(item => {
                    if (item && item.url) {
                        window.open(item.url, '_blank');
                    } else if (item && item.fileData) {
                        const a = document.createElement('a');
                        a.href = item.fileData;
                        a.download = item.fileName;
                        a.click();
                    }
                });
            } else if (action === 'edit') {
                handleEditItem(itemId);
            } else if (action === 'delete') {
                handleDeleteItem(itemId);
            }
            return;
        }

        const card = e.target.closest('.item-card');
        if (card && !e.target.closest('.item-actions')) {
            const itemId = parseInt(card.dataset.itemId);
            DB.items.get(itemId).then(item => {
                if (item && item.url) {
                    window.open(item.url, '_blank');
                } else if (item && item.fileData) {
                    const a = document.createElement('a');
                    a.href = item.fileData;
                    a.download = item.fileName;
                    a.click();
                }
            });
        }
    });

    document.getElementById('itemsGrid').addEventListener('contextmenu', (e) => {
        const card = e.target.closest('.item-card');
        if (card) {
            e.preventDefault();
            const contextMenu = document.getElementById('contextMenu');
            contextMenu.style.left = e.pageX + 'px';
            contextMenu.style.top = e.pageY + 'px';
            contextMenu.classList.add('show');
            contextMenu.dataset.targetId = card.dataset.itemId;
            contextMenu.dataset.targetType = 'item';
        }
    });

    document.getElementById('contextMenu').addEventListener('click', (e) => {
        const menuItem = e.target.closest('.context-menu-item');
        if (menuItem) {
            const contextMenu = document.getElementById('contextMenu');
            const targetId = parseInt(contextMenu.dataset.targetId);
            const targetType = contextMenu.dataset.targetType;
            const action = menuItem.dataset.action;

            if (targetType === 'item') {
                if (action === 'edit') {
                    handleEditItem(targetId);
                } else if (action === 'delete') {
                    handleDeleteItem(targetId);
                }
            } else if (targetType === 'folder') {
                if (action === 'delete') {
                    handleDeleteFolder(targetId);
                }
            }

            contextMenu.classList.remove('show');
        }
    });

    document.addEventListener('click', (e) => {
        if (!e.target.closest('.context-menu')) {
            document.getElementById('contextMenu').classList.remove('show');
        }
    });

    document.getElementById('searchInput').addEventListener('input', (e) => {
        renderItems();
    });

    document.querySelectorAll('.view-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.view-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentView = btn.dataset.view;
            renderItems();
        });
    });

    document.getElementById('exportBtn').addEventListener('click', handleExport);

    document.getElementById('importBtn').addEventListener('click', () => {
        document.getElementById('importFile').click();
    });

    document.getElementById('importFile').addEventListener('change', (e) => {
        if (e.target.files[0]) {
            handleImport(e.target.files[0]);
            e.target.value = '';
        }
    });

    document.getElementById('linkUrl').addEventListener('blur', (e) => {
        const url = e.target.value.trim();
        if (url && !document.getElementById('linkTitle').value) {
            const type = getTypeFromUrl(url);
            document.getElementById('linkType').value = type;
        }
    });

    document.querySelectorAll('.modal').forEach(modal => {
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                modal.classList.remove('show');
            }
        });
    });
};

const init = async () => {
    try {
        await DB.init();
        initEventListeners();
        await renderFolders();
        await renderTags();
        await renderItems();
        console.log('Link Manager initialized successfully');
    } catch (error) {
        console.error('Failed to initialize:', error);
        showToast('初始化失败，请刷新页面重试', 'error');
    }
};

document.addEventListener('DOMContentLoaded', init);
