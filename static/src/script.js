import {checkDb} from "static/src/db";
import {initializeEvents} from "static/src/dom";


$(document).ready(function () {
    checkDb().catch(error => console.error('初始化链接失败', error));
    initializeEvents();
});