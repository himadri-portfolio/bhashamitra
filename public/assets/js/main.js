document.addEventListener('DOMContentLoaded', function() {
    // Mobile Menu
    const mobileBtn = document.getElementById('mobileMenuBtn');
    const mobileMenu = document.getElementById('mobileMenu');
    if(mobileBtn && mobileMenu) {
        mobileBtn.addEventListener('click', () => mobileMenu.classList.toggle('hidden'));
        mobileMenu.querySelectorAll('a').forEach(a => a.addEventListener('click', () => mobileMenu.classList.add('hidden')));
    }

    // FAQ Logic
    document.querySelectorAll('.faq-button').forEach(button => {
        button.addEventListener('click', () => {
            const content = button.nextElementSibling;
            const icon = button.querySelector('.faq-icon');
            content.classList.toggle('open');
            icon.style.transform = content.classList.contains('open') ? 'rotate(180deg)' : 'rotate(0deg)';
        });
    });

    // Back to Top
    const toTop = document.getElementById('backToTop');
    if (toTop) {
        window.addEventListener('scroll', () => {
            if(window.scrollY > 500) {
                toTop.classList.remove('opacity-0', 'invisible');
            } else {
                toTop.classList.add('opacity-0', 'invisible');
            }
        });
        toTop.addEventListener('click', () => window.scrollTo({top: 0, behavior: 'smooth'}));
    }

    // Cookie Consent
    const banner = document.getElementById('cookieBanner');
    const acceptBtn = document.getElementById('acceptCookie');
    const closeBtn = document.getElementById('closeCookie');

    if (banner) {
        if (!localStorage.getItem('cookieAccepted')) {
            setTimeout(() => banner.classList.remove('hidden'), 2000);
        }
        if (acceptBtn) {
            acceptBtn.addEventListener('click', () => {
                localStorage.setItem('cookieAccepted', 'true');
                banner.classList.add('hidden');
            });
        }
        if (closeBtn) {
            closeBtn.addEventListener('click', () => banner.classList.add('hidden'));
        }
    }

    // Star Rating
    const starRatingElements = document.querySelectorAll('.star-rating');
    starRatingElements.forEach(element => {
        const rating = parseInt(element.getAttribute('data-rating'));
        element.innerHTML = '';
        for (let i = 1; i <= 5; i++) {
            const starIcon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
            starIcon.setAttribute('viewBox', '0 0 20 20');
            starIcon.classList.add('w-5', 'h-5');
            if (i <= rating) {
                starIcon.setAttribute('fill', 'currentColor');
            } else {
                starIcon.setAttribute('fill', 'none');
                starIcon.setAttribute('stroke', 'currentColor');
                starIcon.setAttribute('stroke-width', '1.5');
            }
            const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
            path.setAttribute('d', 'M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z');
            if (i <= rating) path.setAttribute('clip-rule', 'evenodd');
            starIcon.appendChild(path);
            element.appendChild(starIcon);
        }
    });

    // Make revealAndCopy globally available or attached to window if needed for inline onclick,
    // BUT best practice is to attach listeners.
    // However, the HTML uses onclick="revealAndCopy(...)". I should expose it.
    window.revealAndCopy = function(btn, number, type) {
        const button = btn;
        // Search relative to the button
        const card = button.closest('.card-hover') || button.parentElement;
        const maskedElement = card.querySelector('.masked-number');
        
        if (!maskedElement) return;

        maskedElement.classList.toggle('revealed');
        if (maskedElement.classList.contains('revealed')) {
            navigator.clipboard.writeText(number).then(() => {
                let feedback = button.querySelector('.copy-feedback');
                if (!feedback) {
                    feedback = document.createElement('span');
                    feedback.className = 'copy-feedback';
                    button.appendChild(feedback);
                }
                feedback.textContent = `${type} নম্বরটি কপি হয়েছে!`;
                feedback.classList.add('show');
                setTimeout(() => {
                    feedback.classList.remove('show');
                }, 2000);
            }).catch(err => {
                console.error('Failed to copy: ', err);
            });
        }
    };
});
