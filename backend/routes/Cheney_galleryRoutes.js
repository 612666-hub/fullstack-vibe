/**
 * 姓名：李浩宇 | 学号：24001010419 | 时间：2026-11-23 | 大模型：Doubao（豆包）
 * 图文路由（MVC - Route 层）：/api/gallery
 */
const express = require('express');
const { Cheney_getGalleryList, Cheney_getGalleryDetail } = require('../controllers/Cheney_galleryController');

const Cheney_galleryRouter = express.Router();

Cheney_galleryRouter.get('/', Cheney_getGalleryList);
Cheney_galleryRouter.get('/:id', Cheney_getGalleryDetail);

module.exports = Cheney_galleryRouter;
