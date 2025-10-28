

(function () {
	'use strict';

	const CSS = `
	.js-toolbar { display:flex; gap:8px; align-items:center; margin:12px auto; max-width:80%; }
	.js-toolbar input[type="search"]{ flex:1; padding:8px 10px; border-radius:6px; border:1px solid #ccc; }
	.js-toolbar button{ padding:8px 10px; border-radius:6px; border:1px solid #888; background:#fff; cursor:pointer }
	.js-toolbar button:focus{ outline:3px solid Highlight; }

	.instrument{ transition: transform .15s ease, box-shadow .15s ease; }
	.instrument:hover{ transform: translateY(-4px); box-shadow:0 6px 18px rgba(0,0,0,.12); }
	.instrument .details-collapsed{ display:none; }

	.lb-overlay{ position:fixed; inset:0; display:flex; align-items:center; justify-content:center; background:rgba(0,0,0,.8); z-index:9999; padding:20px; }
	.lb-content{ max-width:100%; max-height:100%; box-shadow:0 10px 30px rgba(0,0,0,.5); }
	.lb-content img{ max-width:100%; max-height:80vh; display:block; border-radius:6px; }
	.lb-caption{ color:#fff; text-align:center; margin-top:8px; }
	.lb-close{ position:absolute; top:16px; right:16px; background:rgba(255,255,255,.1); color:#fff; border:none; padding:8px 10px; border-radius:6px; cursor:pointer }

	.dark-theme body, .dark-theme { background:#111 !important; color:#eee !important; }
	.dark-theme .instrument{ border-color: rgba(255,255,255,.08); }
	.hidden-by-filter{ display:none !important; }
	`;

	function injectStyles() {
		if (document.getElementById('site-enhancements-styles')) return;
		const s = document.createElement('style');
		s.id = 'site-enhancements-styles';
		s.appendChild(document.createTextNode(CSS));
		document.head.appendChild(s);
	}

	function lazyLoadImages() {
		document.querySelectorAll('img').forEach(img => {
			try { img.loading = img.loading || 'lazy'; } catch (e) { }
		});
	}

	function createToolbar(container) {
		if (!container) return null;
		const toolbar = document.createElement('div');
		toolbar.className = 'js-toolbar';

		const search = document.createElement('input');
		search.type = 'search';
		search.placeholder = 'Search instruments (type to filter)...';
		search.setAttribute('aria-label', 'Search instruments');

		const themeBtn = document.createElement('button');
		themeBtn.type = 'button';
		themeBtn.innerText = 'Toggle theme';
		themeBtn.title = 'Toggle light/dark theme';

		const resetBtn = document.createElement('button');
		resetBtn.type = 'button';
		resetBtn.innerText = 'Reset filter';

		toolbar.appendChild(search);
		toolbar.appendChild(themeBtn);
		toolbar.appendChild(resetBtn);

		container.parentNode.insertBefore(toolbar, container);

		return {toolbar, search, themeBtn, resetBtn};
	}


	function initSupportForm() {
		const form = document.getElementById('supportForm');
		if (!form) return;

		form.addEventListener('submit', async (e) => {
			e.preventDefault();
			

			const formData = new FormData(form);
			const data = Object.fromEntries(formData.entries());
			

			if (!validateSupportForm(data)) {
				return;
			}


			const submitBtn = form.querySelector('button[type="submit"]');
			const originalText = submitBtn.innerText;
			submitBtn.disabled = true;
			submitBtn.innerText = 'Sending...';

			try {

				await new Promise(resolve => setTimeout(resolve, 1500));
				
				showNotification('Thank you! Your message has been sent. We\'ll respond within 24 hours.', 'success');
				
				// Reset form
				form.reset();
			} catch (error) {
				showNotification('Sorry, there was an error sending your message. Please try again.', 'error');
			} finally {

				submitBtn.disabled = false;
				submitBtn.innerText = originalText;
			}
		});
	}

	function validateSupportForm(data) {
		const errors = [];
		
		if (!data.name || data.name.trim().length < 2) {
			errors.push('Please enter your name (minimum 2 characters)');
		}
		
		if (!data.email || !data.email.match(/^[^\s@]+@[^\s@]+\.[^\s@]+$/)) {
			errors.push('Please enter a valid email address');
		}
		
		if (!data.topic) {
			errors.push('Please select a topic');
		}
		
		if (!data.message || data.message.trim().length < 10) {
			errors.push('Please enter a message (minimum 10 characters)');
		}
		
		if (errors.length > 0) {
			showNotification(errors.join('\n'), 'error');
			return false;
		}
		
		return true;
	}

	function showNotification(message, type = 'info') {

		const existingNotification = document.querySelector('.notification');
		if (existingNotification) {
			existingNotification.remove();
		}


		const notification = document.createElement('div');
		notification.className = `notification ${type}`;
		notification.style.cssText = `
			position: fixed;
			top: 20px;
			right: 20px;
			padding: 15px 25px;
			border-radius: 6px;
			background: ${type === 'success' ? '#4CAF50' : type === 'error' ? '#f44336' : '#2196F3'};
			color: white;
			box-shadow: 0 2px 10px rgba(0,0,0,0.1);
			z-index: 1000;
			animation: slideIn 0.3s ease;
		`;
		notification.textContent = message;


		const style = document.createElement('style');
		style.textContent = `
			@keyframes slideIn {
				from { transform: translateX(100%); opacity: 0; }
				to { transform: translateX(0); opacity: 1; }
			}
		`;
		document.head.appendChild(style);


		document.body.appendChild(notification);


		setTimeout(() => {
			notification.style.animation = 'slideOut 0.3s ease';
			notification.addEventListener('animationend', () => notification.remove());
		}, 5000);
	}

	function initSearch(container, searchInput) {
		if (!container || !searchInput) return;
		const cards = Array.from(container.querySelectorAll('.instrument'));

		function doFilter() {
			const q = searchInput.value.trim().toLowerCase();
			if (!q) {
				cards.forEach(c => c.classList.remove('hidden-by-filter'));
				return;
			}
			cards.forEach(card => {
				const title = (card.querySelector('h3')?.textContent || '').toLowerCase();
				const body = (card.textContent || '').toLowerCase();
				const match = title.includes(q) || body.includes(q);
				card.classList.toggle('hidden-by-filter', !match);
			});
		}

		searchInput.addEventListener('input', doFilter);

		return {doFilter};
	}

	function initTheme(btn) {
		const root = document.documentElement;
		const stored = localStorage.getItem('site-theme');
		if (stored === 'dark') root.classList.add('dark-theme');

		if (!btn) return;
		btn.addEventListener('click', () => {
			const isDark = root.classList.toggle('dark-theme');
			localStorage.setItem('site-theme', isDark ? 'dark' : 'light');
			btn.setAttribute('aria-pressed', String(isDark));
		});
	}

	function initAccordions(container) {
		if (!container) return;
		container.querySelectorAll('.instrument').forEach(card => {
			const p = card.querySelector('p');
			if (!p) return;

			if (card.querySelector('.details-toggle')) return;

			const btn = document.createElement('button');
			btn.type = 'button';
			btn.className = 'details-toggle';
			btn.textContent = 'Details';
			btn.setAttribute('aria-expanded', 'true');
			btn.style.marginTop = '8px';


			btn.addEventListener('click', () => {
				const expanded = btn.getAttribute('aria-expanded') === 'true';
				btn.setAttribute('aria-expanded', String(!expanded));
				p.classList.toggle('details-collapsed', expanded);
			});

			card.appendChild(btn);
		});
	}

	function initLightbox() {
		let overlay = null;
		let lastFocused = null;

		function close() {
			if (!overlay) return;
			overlay.remove();
			overlay = null;
			if (lastFocused) lastFocused.focus();
			document.removeEventListener('keydown', onKey);
		}

		function onKey(e) {
			if (e.key === 'Escape') close();
			if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') e.preventDefault();
		}

		document.addEventListener('click', (e) => {
			const img = e.target.closest('.instrument img');
			if (!img) return;
			e.preventDefault();
			lastFocused = document.activeElement;
			overlay = document.createElement('div');
			overlay.className = 'lb-overlay';
			overlay.setAttribute('role','dialog');
			overlay.setAttribute('aria-modal','true');

			const content = document.createElement('div');
			content.className = 'lb-content';
			const big = document.createElement('img');
			big.src = img.src;
			big.alt = img.alt || '';
			content.appendChild(big);

			const caption = document.createElement('div');
			caption.className = 'lb-caption';
			caption.textContent = img.alt || '';

			const closeBtn = document.createElement('button');
			closeBtn.className = 'lb-close';
			closeBtn.type = 'button';
			closeBtn.innerText = 'Close';
			closeBtn.addEventListener('click', close);

			overlay.appendChild(content);
			overlay.appendChild(caption);
			overlay.appendChild(closeBtn);

			overlay.addEventListener('click', (ev) => { if (ev.target === overlay) close(); });

			document.body.appendChild(overlay);
			closeBtn.focus();
			document.addEventListener('keydown', onKey);
		});
	}

	function initSmoothScroll() {
		document.addEventListener('click', (e) => {
			const a = e.target.closest('a[href^="#"]');
			if (!a) return;
			const href = a.getAttribute('href');
			if (!href || href === '#') return;
			const target = document.querySelector(href);
			if (target) {
				e.preventDefault();
				target.scrollIntoView({behavior: 'smooth', block: 'start'});
				history.replaceState(null, '', href);
			}
		});
	}

	function autoInsertToolbarAndInit() {
		const container = document.querySelector('.instruments-container');
		injectStyles();
		lazyLoadImages();
		initLightbox();
		initSmoothScroll();

		if (!container) return;
		const { toolbar, search, themeBtn, resetBtn } = createToolbar(container) || {};
		initTheme(themeBtn);
		const searchApi = initSearch(container, search);
		initAccordions(container);

		if (resetBtn && search) resetBtn.addEventListener('click', () => { search.value = ''; search.dispatchEvent(new Event('input')); search.focus(); });
	}


	(function() {
		var navLinks = document.querySelectorAll('.nav-btns a, .sidebar a');
		var current = window.location.pathname.split('/').pop();
		navLinks.forEach(function(link) {
			if (link.getAttribute('href') === current) {
				link.style.background = '#022e6b';
				link.style.color = '#fff';
			}
		});
	})();


	(function() {
		var nav = document.querySelector('.nav-btns');
		if (!nav) return;
		var menuBtn = document.createElement('button');
		menuBtn.textContent = 'Menu';
		menuBtn.className = 'menu-toggle';
		menuBtn.style.marginRight = '12px';
		menuBtn.style.padding = '8px 16px';
		menuBtn.style.borderRadius = '6px';
		menuBtn.style.border = '1px solid #0645ad';
		menuBtn.style.background = '#fff';
		menuBtn.style.cursor = 'pointer';
		nav.parentNode.insertBefore(menuBtn, nav);
		menuBtn.addEventListener('click', function() {
			nav.style.display = (nav.style.display === 'flex' || nav.style.display === '') ? 'none' : 'flex';
		});
		window.addEventListener('resize', function() {
			nav.style.display = window.innerWidth > 700 ? 'flex' : '';
		});
	})();


	(function() {
		var forms = document.querySelectorAll('form');
		forms.forEach(function(form) {
			form.addEventListener('submit', function(e) {
				e.preventDefault();
				alert('Thank you for your message! We will get back to you soon.');
				form.reset();
			});
		});
	})();


	(function() {
		if (!document.querySelector('.musicians-grid')) return;

		document.querySelectorAll('.musician-card').forEach(function(card, idx) {
			var btn = document.createElement('button');
			btn.textContent = 'Connect';
			btn.className = 'connect-btn';
			btn.style.marginTop = '8px';
			btn.style.padding = '8px 18px';
			btn.style.borderRadius = '6px';
			btn.style.border = '1px solid #0645ad';
			btn.style.background = '#0645ad';
			btn.style.color = '#fff';
			btn.style.cursor = 'pointer';
			card.appendChild(btn);
			btn.addEventListener('click', function() {
				showConnectModal(card);
			});
		});

		function showConnectModal(card) {
			var name = card.querySelector('h3').textContent;
			var instrument = card.querySelector('.instrument-tag').textContent;
			var email = card.querySelector('.contact-info a').getAttribute('href').replace('mailto:', '');
			var overlay = document.createElement('div');
			overlay.className = 'connect-overlay';
			overlay.style.position = 'fixed';
			overlay.style.inset = '0';
			overlay.style.background = 'rgba(0,0,0,0.7)';
			overlay.style.display = 'flex';
			overlay.style.alignItems = 'center';
			overlay.style.justifyContent = 'center';
			overlay.style.zIndex = '9999';

			var modal = document.createElement('div');
			modal.style.background = '#fff';
			modal.style.borderRadius = '10px';
			modal.style.padding = '32px 28px';
			modal.style.boxShadow = '0 2px 18px rgba(0,0,0,.18)';
			modal.style.maxWidth = '350px';
			modal.style.textAlign = 'center';

			modal.innerHTML = '<h2>Connect with ' + name + '</h2>' +
				'<div style="margin-bottom:10px;">Instrument: <b>' + instrument + '</b></div>' +
				'<form>' +
				'<input type="hidden" name="to" value="' + email + '">' +
				'<label for="yourname">Your Name</label><br>' +
				'<input type="text" id="yourname" name="yourname" style="width:90%;margin-bottom:10px;"><br>' +
				'<label for="youremail">Your Email</label><br>' +
				'<input type="email" id="youremail" name="youremail" style="width:90%;margin-bottom:10px;"><br>' +
				'<label for="message">Message</label><br>' +
				'<textarea id="message" name="message" rows="3" style="width:90%;margin-bottom:14px;"></textarea><br>' +
				'<button type="submit" style="background:#0645ad;color:#fff;padding:8px 18px;border:none;border-radius:6px;">Send</button>' +
				'</form>' +
				'<button type="button" class="close-modal" style="margin-top:14px;background:#eee;padding:6px 18px;border-radius:6px;border:none;">Close</button>';

			overlay.appendChild(modal);
			document.body.appendChild(overlay);
			modal.querySelector('.close-modal').onclick = function() {
				overlay.remove();
			};
			modal.querySelector('form').onsubmit = function(e) {
				e.preventDefault();
				alert('Your message to ' + name + ' has been sent!');
				overlay.remove();
			};
		}
	})();

	if (document.readyState === 'loading') {
		document.addEventListener('DOMContentLoaded', autoInsertToolbarAndInit);
	} else {
		autoInsertToolbarAndInit();
	}

})();

