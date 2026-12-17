/**
 * Meshi Drive (メシドライブ) Meta広告LP スクリプト
 * フォームバリデーション、UIインタラクション、フローティングCTA制御、Scroll Reveal
 */

document.addEventListener('DOMContentLoaded', () => {
  // 1. スムーズスクロール制御
  const scrollButtons = document.querySelectorAll('a[href^="#"]');
  scrollButtons.forEach(anchor => {
    anchor.addEventListener('click', function (e) {
      e.preventDefault();
      const targetId = this.getAttribute('href');
      if (targetId === '#') return;
      const targetElement = document.querySelector(targetId);
      if (targetElement) {
        targetElement.scrollIntoView({
          behavior: 'smooth',
          block: 'start'
        });
        
        // フォームへの誘導の場合、最初の入力欄にフォーカス
        if (targetId === '#contact-form') {
          setTimeout(() => {
            const firstInput = document.getElementById('shop_name');
            if (firstInput) firstInput.focus();
          }, 600);
        }
      }
    });
  });

  // 2. フローティングCTAバーの表示制御
  const floatingCta = document.getElementById('floating-cta');
  const heroSection = document.getElementById('hero');
  const formSection = document.getElementById('contact-form');

  if (floatingCta && heroSection && formSection) {
    const handleScroll = () => {
      const heroBottom = heroSection.getBoundingClientRect().bottom;

      // フォームはヒーロー内にあるため、ヒーローを過ぎたら表示
      if (heroBottom < 0) {
        floatingCta.classList.add('visible');
      } else {
        floatingCta.classList.remove('visible');
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();
  }

  // 3. Scroll Reveal アニメーション (Intersection Observer)
  const revealElements = document.querySelectorAll('.reveal-on-scroll');
  if (revealElements.length > 0) {
    const observerOptions = {
      root: null,
      rootMargin: '0px 0px -50px 0px',
      threshold: 0.1
    };

    const revealObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, observerOptions);

    revealElements.forEach(el => revealObserver.observe(el));
  }

  // 4. フォームバリデーション & 送信処理
  const forms = Array.from(document.querySelectorAll('form.inquiry-form'));
  const form = forms[0]; // 計測用（先頭のフォーム）
  const modal = document.getElementById('completion-modal');
  const modalCloseBtn = document.getElementById('modal-close-btn');

  forms.forEach(form => {
  // 無料相談 / 資料請求 の切り替え
  const box = form.closest('.form-box');
  const tabs = box ? box.querySelectorAll('.inquiry-tab') : [];
  if (tabs.length) {
    const typeInput = form.elements['inquiry_type'];
    const titleEl = box.querySelector('.form-title');
    const btnEl = form.querySelector('.submit-btn');
    const texts = {
      '無料相談': { title: '無料相談はこちらから', btn: '今すぐ無料で相談する' },
      '資料請求': { title: '資料請求はこちらから', btn: '資料を請求する' }
    };
    tabs.forEach(tab => {
      tab.addEventListener('click', () => {
        const type = tab.dataset.type;
        tabs.forEach(t => {
          const on = t === tab;
          t.classList.toggle('is-active', on);
          t.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
        typeInput.value = type;
        titleEl.textContent = texts[type].title;
        btnEl.textContent = texts[type].btn;
      });
    });
  }

  {
    const SSGFORM_ENDPOINT = 'https://ssgform.com/s/PM2GnhncvUNt';

    // 必須項目の定義
    const requiredFields = [
      { id: 'shop_name', name: '店舗名', type: 'text' },
      { id: 'manager_name', name: '担当者名', type: 'text' },
      { id: 'email', name: 'メールアドレス（返信先）', type: 'email' },
      { id: 'phone', name: '電話番号（返信先）', type: 'tel' }
    ];

    // 入力時のリアルタイムエラークリア
    requiredFields.forEach(field => {
      if (field.type === 'radio') {
        const radios = form.querySelectorAll(`input[name="${field.name}"]`);
        radios.forEach(radio => {
          radio.addEventListener('change', () => {
            const errElem = form.querySelector(`[data-err="${field.name}"]`);
            if (errElem) errElem.classList.remove('visible');
          });
        });
      } else {
        const input = form.elements[field.id];
        if (input) {
          input.addEventListener('input', () => {
            input.classList.remove('is-invalid');
            const errElem = form.querySelector(`[data-err="${field.id}"]`);
            if (errElem) errElem.classList.remove('visible');
          });
        }
      }
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      let isValid = true;
      let firstErrorElement = null;

      // バリデーション実行
      requiredFields.forEach(field => {
        if (field.type === 'radio') {
          const checked = form.querySelector(`input[name="${field.name}"]:checked`);
          const errElem = form.querySelector(`[data-err="${field.name}"]`);
          if (!checked) {
            isValid = false;
            if (errElem) {
              errElem.textContent = `${field.label}を選択してください。`;
              errElem.classList.add('visible');
            }
            if (!firstErrorElement) {
              firstErrorElement = form.querySelector(`input[name="${field.name}"]`);
            }
          } else {
            if (errElem) errElem.classList.remove('visible');
          }
        } else {
          const input = form.elements[field.id];
          const errElem = form.querySelector(`[data-err="${field.id}"]`);
          if (!input) return;

          const val = input.value.trim();

          if (!val) {
            isValid = false;
            input.classList.add('is-invalid');
            if (errElem) {
              errElem.textContent = `${field.name}を入力してください。`;
              errElem.classList.add('visible');
            }
            if (!firstErrorElement) firstErrorElement = input;
          } else if (field.type === 'email') {
            // メールアドレス正規表現チェック
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!emailRegex.test(val)) {
              isValid = false;
              input.classList.add('is-invalid');
              if (errElem) {
                errElem.textContent = '有効なメールアドレスを入力してください。';
                errElem.classList.add('visible');
              }
              if (!firstErrorElement) firstErrorElement = input;
            }
          } else if (field.type === 'tel') {
            // 電話番号形式チェック（10〜11桁の数字）
            const telClean = val.replace(/[-ー\s]/g, '');
            if (!/^\d{10,11}$/.test(telClean)) {
              isValid = false;
              input.classList.add('is-invalid');
              if (errElem) {
                errElem.textContent = '正しい電話番号（10〜11桁の半角数字）を入力してください。';
                errElem.classList.add('visible');
              }
              if (!firstErrorElement) firstErrorElement = input;
            }
          }
        }
      });

      if (!isValid) {
        track('Form_ValidationError');
        if (firstErrorElement) {
          firstErrorElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
          if (firstErrorElement.focus) firstErrorElement.focus();
        }
        return;
      }

      // 送信中ステート表示
      const submitBtn = form.querySelector('.submit-btn');
      const originalBtnText = submitBtn.textContent;
      submitBtn.disabled = true;
      submitBtn.textContent = '送信中...';

      // SSGformへ送信（通知メール・自動返信はSSGform側の設定）
      const labels = {
        shop_name: '店舗名',
        manager_name: '担当者名',
        concern: '現在のお悩み',
        email: 'email',
        phone: '電話番号',
        inquiry_type: 'お問い合わせ種別'
      };
      // 送信方法: ブラウザの通常のフォーム送信（ページ遷移）で行う。
      // fetchでの送信は、SSGformがCORSを許可していないため失敗する（2026-12 に判明）。
      // 送信後は SSGform の「送信後転送先URL」（このLPの /?sent=1）に戻り、下の ?sent=1 処理で完了表示とLead計測を行う。
      const sendForm = document.createElement('form');
      sendForm.method = 'POST';
      sendForm.action = SSGFORM_ENDPOINT;
      sendForm.enctype = 'multipart/form-data';
      sendForm.style.display = 'none';
      Object.keys(labels).forEach(name => {
        const el = form.elements[name];
        if (!el) return;
        const value = (el.value !== undefined ? el.value : '').trim();
        const checked = el.length ? form.querySelector(`input[name="${name}"]:checked`) : null;
        const input = document.createElement('input');
        input.type = 'hidden';
        input.name = labels[name];
        input.value = checked ? checked.value : value;
        sendForm.appendChild(input);
      });
      document.body.appendChild(sendForm);
      track('Form_Submit');
      // Pixelの送信を待つため少しだけ遅らせる
      setTimeout(() => sendForm.submit(), 300);
      // 戻るボタンで戻ってきたときにボタンが「送信中」のままにならないようにする
      window.addEventListener('pageshow', () => {
        submitBtn.disabled = false;
        submitBtn.textContent = originalBtnText;
      });
    });
  }
  });

  // 送信完了後にSSGformから戻ってきたとき（?sent=1）: 完了表示とMeta広告のLead計測
  if (/[?&]sent=1(&|$)/.test(location.search)) {
    if (typeof fbq === 'function') fbq('track', 'Lead');
    if (modal) {
      modal.classList.add('active');
      document.body.style.overflow = 'hidden';
    }
    try { history.replaceState(null, '', location.pathname + location.hash); } catch (e) {}
  }

  // 5. 離脱分析用の計測（Meta Pixel カスタムイベント。入力内容は送らず、段階の名前だけ送る）
  const track = (name, params) => {
    if (typeof fbq === 'function') fbq('trackCustom', name, params || {});
  };
  const sent = {};
  const once = (name, params) => {
    if (sent[name]) return;
    sent[name] = true;
    track(name, params);
  };

  // 5-1. スクロール到達率（25/50/75/100%）
  const depthMarks = [25, 50, 75, 100];
  const onDepthScroll = () => {
    const doc = document.documentElement;
    const max = doc.scrollHeight - window.innerHeight;
    if (max <= 0) return;
    const pct = Math.round((window.scrollY / max) * 100);
    depthMarks.forEach(m => { if (pct >= m) once('Scroll' + m); });
  };
  window.addEventListener('scroll', onDepthScroll, { passive: true });

  // 5-2. セクション到達（どこまで読まれたか）
  const sectionMap = [
    { sel: '#hero', name: 'View_Hero' },
    { sel: '.solutions-grid', name: 'View_Solution' },
    { sel: '.tax-timing-section', name: 'View_WhyNow' },
    { sel: '.brand-showcase-grid', name: 'View_ProvenBrand' }
    // View_Form は削除: フォームがヒーロー内にあり、開いた直後に発火して実態と合わないため（フォーム到達は Form_Start で見る）
  ];
  if ('IntersectionObserver' in window) {
    const secObserver = new IntersectionObserver((entries, obs) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          once(entry.target.getAttribute('data-track'));
          obs.unobserve(entry.target);
        }
      });
    }, { threshold: 0.3 });
    sectionMap.forEach(({ sel, name }) => {
      const el = document.querySelector(sel);
      if (el) { el.setAttribute('data-track', name); secObserver.observe(el); }
    });
  }

  // 5-3. 滞在時間（10秒・30秒・60秒）
  [10, 30, 60].forEach(sec => setTimeout(() => once('Stay' + sec + 's'), sec * 1000));

  // 5-4. CTAボタンのクリック
  document.querySelectorAll('a[href="#contact-form"]').forEach(a => {
    a.addEventListener('click', () => track('Click_CTA', {
      place: a.closest('header') ? 'header' : a.closest('#hero') ? 'hero' : a.closest('#floating-cta') ? 'floating' : 'section'
    }));
  });

  // 5-5. フォームの入力進捗（どの項目で止まるか）
  forms.forEach(form => {
    form.addEventListener('focusin', (e) => {
      const t = e.target;
      if (!t || !t.name) return;
      once('Form_Start');
      once('Form_Focus_' + t.name);
    });
    form.addEventListener('submit', () => track('Form_SubmitAttempt'));
  });

  // モーダルクローズ
  if (modalCloseBtn && modal) {
    modalCloseBtn.addEventListener('click', () => {
      modal.classList.remove('active');
      document.body.style.overflow = '';
    });

    modal.addEventListener('click', (e) => {
      if (e.target === modal) {
        modal.classList.remove('active');
        document.body.style.overflow = '';
      }
    });
  }
});


// メニュー紹介スライダーのドット表示（スマホのスワイプ位置に合わせて切り替え）
(function () {
  var grid = document.querySelector('.brand-showcase-grid');
  var dots = document.querySelectorAll('.brand-dots i');
  if (!grid || !dots.length) return;
  grid.addEventListener('scroll', function () {
    var cards = grid.querySelectorAll('.brand-mini-card');
    var idx = 0;
    var best = Infinity;
    cards.forEach(function (c, i) {
      var d = Math.abs(c.offsetLeft - grid.scrollLeft - grid.firstElementChild.offsetLeft);
      if (d < best) { best = d; idx = i; }
    });
    dots.forEach(function (d, i) { d.classList.toggle('on', i === idx); });
  }, { passive: true });
})();

// メニュー紹介スライダーの「次へ」ボタン（薄い矢印）
(function () {
  var grid = document.querySelector('.brand-showcase-grid');
  var btn = document.querySelector('.brand-next');
  if (!grid || !btn) return;
  function update() {
    var atEnd = grid.scrollLeft + grid.clientWidth >= grid.scrollWidth - 4;
    btn.classList.toggle('is-hidden', atEnd);
  }
  btn.addEventListener('click', function () {
    var card = grid.querySelector('.brand-mini-card');
    var step = card ? card.getBoundingClientRect().width + 12 : grid.clientWidth * 0.8;
    grid.scrollBy({ left: step, behavior: 'smooth' });
  });
  grid.addEventListener('scroll', update, { passive: true });
  update();
})();
