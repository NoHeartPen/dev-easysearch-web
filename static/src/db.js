// 数据库相关操作

import localforage from 'localforage';
import {
    createResultLink,
    initCreateLink,
    initCreateTags,
    visibleCheckedResults,
} from 'static/src/dom';
import {doSearch} from 'static/src/apifetch';

// 数字字符串是现有 IndexedDB 链接主键，其他键存储初始化状态。
const isLinkKey = key => /^\d+$/.test(key);

async function initializeData() {
    const response = await fetch('/init-urls', {method: 'POST'});
    if (!response.ok) {
        throw new Error('获取初始化链接配置失败');
    }
    const links = await response.json();
    await Promise.all(links.map((link, index) => localforage.setItem(String(index), link)));
    await localforage.setItem('init-visit', true);
}

/**
 * 收到链接检查结果后，遍历数据库并渲染相关链接
 * @param word
 * @param $searchList
 * @returns {Promise<void>}
 */
export async function creatResultLinks(word, $searchList) {
    await localforage.iterate((value, key) => {
        if (isLinkKey(key)) {
            createResultLink(value, key, word, $searchList);
        }
    });
}

/**
 * 向后台提交搜索链接
 * @param word 需要查找的单词
 * @returns {Promise<void>}
 */
export async function checkResultInBackend(word) {
    const links = [];
    await localforage.iterate((value, key) => {
        if (isLinkKey(key) && value.need_check !== false && value.check_method === 'get') {
            links.push({
                url_index: key,
                search_url: value.search_url.replace('{w}', word),
                check_method: value.check_method,
                not_found_text: value.not_found_text
            });
        }
    });
    if (!links.length) return {};
    const response = await doSearch(links);
    return response.json();
}

/**
 * 显示 URL 的所有可编辑的信息
 * @param index{string} 需要修改的元素的 DOM id，也是数据库的索引
 */
export function showUrlAllInfo(index) {
    localforage.getItem(`${index}`).then(function (data) {
        // 填充模态弹窗内容
        $('#index_id').val(index);
        $('#title').val(data.title || '');
        $('#base_url').val(data.base_url || '');
        $('#search_url').val(data.search_url || '');
        $('#check_method').val(data.check_method || 'get');
        $('#not_found_text').val(data.not_found_text || '');
        $('#need_check').prop('checked', data.need_check || false);
        $('#auto_open').prop('checked', data.auto_open || false);
        $('#tags').val(data.tags || '');
        $('#show_in_start').prop('checked', data.show_in_start || false);
        $('#no_result_not_show').prop('checked', data.no_result_not_show || false);

        // 显示模态弹窗
        const modal = new bootstrap.Modal($('#dataModal')[0]);
        modal.show();
    }).catch(function (err) {
        console.error('查询数据时出错:', err);
    });
}


async function applyLinkChange(change) {
    try {
        await change;
        bootstrap.Modal.getInstance(document.getElementById('dataModal'))?.hide();
        await processTagsAndLinks();
    } catch (err) {
        console.error('更新链接时出错:', err);
    }
}

export function updateData2Db(index, updatedData) {
    return applyLinkChange(localforage.setItem(index, updatedData));
}

export function deleteDataFromDb(index) {
    return applyLinkChange(localforage.removeItem(index));
}

async function processTagsAndLinks() {
    $('#resultsList').empty();
    $('#table-url-links-container').empty();
    const allTags = new Set();
    await localforage.iterate((value, key) => {
        if (!isLinkKey(key)) return;
        initCreateLink(value, key);
        for (const tag of (value.tags || '').split(',')) {
            if (tag.trim()) allTags.add(tag.trim());
        }
    });
    initCreateTags(allTags);
}

/**
 * 从数据库读取搜索链接数据，同时渲染到屏幕上
 * 如果是第一次访问，那么读取后再渲染
 */
export async function checkDb() {
    localforage.config({
        driver: localforage.INDEXEDDB,
        name: 'easySearch',
        version: 1,
        storeName: 'userData',
        description: '用户数据存储'
    });
    if (await localforage.getItem('init-visit') === null) {
        await initializeData();
    }
    await processTagsAndLinks();
}

/*
 * 加载 localStorage 中保存的选中状态
 */
export function loadCheckedTags() {
    const checkedTagsString = localStorage.getItem('checked-tags');
    if (checkedTagsString) {
        const checkedTags = checkedTagsString.split(',');
        // 根据标签选中对应的元素
        checkedTags.forEach(tag => {
            $(`.tag-checkbox[value="${tag.trim()}"]`).prop('checked', true);
        });
        visibleCheckedResults(checkedTags);
    }
}

export async function getNextAvailableIndex() {
    const keys = await localforage.keys();
    const used = new Set(keys.filter(isLinkKey).map(Number));
    let index = 0;
    while (used.has(index)) index++;
    return index;
}

/**
 * 导出数据到 JSON 文件
 * @param transformedData
 */
function downloadJsonFile(transformedData) {
    // 获取当前日期和时间作为下载文件名
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    const hours = String(now.getHours()).padStart(2, '0');
    const minutes = String(now.getMinutes()).padStart(2, '0');
    const seconds = String(now.getSeconds()).padStart(2, '0');
    const formattedDate = `${year}-${month}-${day}_${hours}-${minutes}-${seconds}`;

    // 导出数据
    const jsonData = JSON.stringify(transformedData, null, 2);
    const blob = new Blob([jsonData], {type: 'application/json'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `easy_search_links_data_${formattedDate}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
}

/**
 * 读取所有数据并导出为 JSON 格式
 */
export function exportLinks() {
    const transformedData = [];
    localforage.iterate(function (value) {
        transformedData.push({
            base_url: value.base_url || '',
            title: value.title || '',
            search_url: value.search_url || '',
            check_method: value.check_method || '',
            not_found_text: value.not_found_text || '',
            // 默认不检查
            need_check: value.need_check || false,
            auto_open: value.auto_open || true,
            status: '',
            tags: value.tags || '',
            show_in_start: value.show_in_start || true,
            no_result_not_show: value.no_result_not_show || true
        });
    }).then(function () {
        downloadJsonFile(transformedData);
    }).catch(function (err) {
        console.error(err);
    });
}
