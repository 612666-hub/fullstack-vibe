/**
 * 姓名：李浩宇 | 学号：24001010419 | 时间：2026-11-23 | 大模型：Doubao（豆包）
 * 首页 Canvas 背景动画：粒子网络 + 鼠标交互，原生 JavaScript 实现
 */
(function () {
  'use strict';

  var Cheney_canvas = document.getElementById('Cheney_canvas');
  if (!Cheney_canvas) {
    return;
  }

  var Cheney_ctx = Cheney_canvas.getContext('2d');
  var Cheney_dpr = Math.min(window.devicePixelRatio || 1, 2);
  var Cheney_width = 0;
  var Cheney_height = 0;
  var Cheney_particles = [];
  var Cheney_linkDistance = 140;
  var Cheney_mouse = { x: -9999, y: -9999 };
  var Cheney_rafId = null;

  var Cheney_palette = [
    { line: '53, 224, 208', dot: '53, 224, 208' },
    { line: '79, 140, 255', dot: '120, 170, 255' },
    { line: '160, 190, 255', dot: '200, 220, 255' }
  ];

  /**
   * 粒子构造函数
   * @param {number} Cheney_x
   * @param {number} Cheney_y
   */
  function Cheney_Particle(Cheney_x, Cheney_y) {
    this.x = Cheney_x;
    this.y = Cheney_y;
    this.vx = (Math.random() - 0.5) * 0.35;
    this.vy = (Math.random() - 0.5) * 0.35;
    this.radius = Math.random() * 1.6 + 1.1;
    this.color = Cheney_palette[Math.floor(Math.random() * Cheney_palette.length)];
    this.phase = Math.random() * Math.PI * 2;
  }

  Cheney_Particle.prototype.update = function () {
    this.x += this.vx;
    this.y += this.vy;
    this.phase += 0.02;

    // 边界回弹
    if (this.x < -20) { this.x = -20; this.vx *= -1; }
    if (this.x > Cheney_width + 20) { this.x = Cheney_width + 20; this.vx *= -1; }
    if (this.y < -20) { this.y = -20; this.vy *= -1; }
    if (this.y > Cheney_height + 20) { this.y = Cheney_height + 20; this.vy *= -1; }

    // 鼠标轻微排斥
    var Cheney_dx = this.x - Cheney_mouse.x;
    var Cheney_dy = this.y - Cheney_mouse.y;
    var Cheney_dist = Math.sqrt(Cheney_dx * Cheney_dx + Cheney_dy * Cheney_dy);
    if (Cheney_dist < 90 && Cheney_dist > 0.1) {
      this.x += (Cheney_dx / Cheney_dist) * 1.4;
      this.y += (Cheney_dy / Cheney_dist) * 1.4;
    }
  };

  Cheney_Particle.prototype.draw = function () {
    var Cheney_alpha = 0.55 + Math.sin(this.phase) * 0.22;
    Cheney_ctx.beginPath();
    Cheney_ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
    Cheney_ctx.fillStyle = 'rgba(' + this.color.dot + ', ' + Cheney_alpha.toFixed(3) + ')';
    Cheney_ctx.fill();
  };

  /**
   * 计算粒子数量（按屏幕面积自适应）
   */
  function Cheney_computeCount() {
    var Cheney_area = Cheney_width * Cheney_height;
    var Cheney_count = Math.floor(Cheney_area / 14000);
    return Math.max(36, Math.min(Cheney_count, 110));
  }

  /**
   * 重建粒子
   */
  function Cheney_buildParticles() {
    Cheney_particles = [];
    var Cheney_count = Cheney_computeCount();
    for (var Cheney_i = 0; Cheney_i < Cheney_count; Cheney_i++) {
      Cheney_particles.push(
        new Cheney_Particle(Math.random() * Cheney_width, Math.random() * Cheney_height)
      );
    }
  }

  /**
   * 画布尺寸自适应
   */
  function Cheney_resize() {
    Cheney_width = window.innerWidth;
    Cheney_height = window.innerHeight;
    Cheney_canvas.width = Math.floor(Cheney_width * Cheney_dpr);
    Cheney_canvas.height = Math.floor(Cheney_height * Cheney_dpr);
    Cheney_canvas.style.width = Cheney_width + 'px';
    Cheney_canvas.style.height = Cheney_height + 'px';
    Cheney_ctx.setTransform(Cheney_dpr, 0, 0, Cheney_dpr, 0, 0);
    Cheney_buildParticles();
  }

  /**
   * 绘制连线
   */
  function Cheney_drawLinks() {
    for (var Cheney_i = 0; Cheney_i < Cheney_particles.length; Cheney_i++) {
      for (var Cheney_j = Cheney_i + 1; Cheney_j < Cheney_particles.length; Cheney_j++) {
        var Cheney_a = Cheney_particles[Cheney_i];
        var Cheney_b = Cheney_particles[Cheney_j];
        var Cheney_dx = Cheney_a.x - Cheney_b.x;
        var Cheney_dy = Cheney_a.y - Cheney_b.y;
        var Cheney_len = Math.sqrt(Cheney_dx * Cheney_dx + Cheney_dy * Cheney_dy);

        if (Cheney_len < Cheney_linkDistance) {
          var Cheney_alpha = (1 - Cheney_len / Cheney_linkDistance) * 0.32;
          Cheney_ctx.beginPath();
          Cheney_ctx.moveTo(Cheney_a.x, Cheney_a.y);
          Cheney_ctx.lineTo(Cheney_b.x, Cheney_b.y);
          Cheney_ctx.strokeStyle = 'rgba(' + Cheney_a.color.line + ', ' + Cheney_alpha.toFixed(3) + ')';
          Cheney_ctx.lineWidth = 0.8;
          Cheney_ctx.stroke();
        }
      }
    }
  }

  /**
   * 主循环
   */
  function Cheney_animate() {
    Cheney_ctx.clearRect(0, 0, Cheney_width, Cheney_height);
    Cheney_drawLinks();
    for (var Cheney_i = 0; Cheney_i < Cheney_particles.length; Cheney_i++) {
      Cheney_particles[Cheney_i].update();
      Cheney_particles[Cheney_i].draw();
    }
    Cheney_rafId = window.requestAnimationFrame(Cheney_animate);
  }

  // 事件绑定
  window.addEventListener('resize', Cheney_resize);
  window.addEventListener('mousemove', function (Cheney_event) {
    Cheney_mouse.x = Cheney_event.clientX;
    Cheney_mouse.y = Cheney_event.clientY;
  });
  window.addEventListener('mouseleave', function () {
    Cheney_mouse.x = -9999;
    Cheney_mouse.y = -9999;
  });
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) {
      if (Cheney_rafId) {
        window.cancelAnimationFrame(Cheney_rafId);
        Cheney_rafId = null;
      }
    } else if (!Cheney_rafId) {
      Cheney_animate();
    }
  });

  Cheney_resize();
  Cheney_animate();
  console.log('[首页] Canvas 粒子背景动画已启动，粒子数量：' + Cheney_particles.length);
})();
