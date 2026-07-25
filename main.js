// ============================================
// THEME TOGGLE
// ============================================
const themeToggle = document.querySelector('.theme-toggle');
const htmlElement = document.documentElement;

const initializeTheme = () => {
    const savedTheme = localStorage.getItem('theme') || 'dark';
    htmlElement.setAttribute('data-theme', savedTheme);
    updateThemeIcon(savedTheme);
};

const updateThemeIcon = (theme) => {
    themeToggle.setAttribute('aria-checked', theme === 'light');
};

themeToggle.addEventListener('click', () => {
    const currentTheme = htmlElement.getAttribute('data-theme');
    const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
    htmlElement.setAttribute('data-theme', newTheme);
    localStorage.setItem('theme', newTheme);
    updateThemeIcon(newTheme);
});

initializeTheme();

// ============================================
// SMOOTH SCROLL & ACTIVE NAV LINK
// ============================================
const navLinks = document.querySelectorAll('.nav-link');
const sections = document.querySelectorAll('section[id]');

const updateActiveNav = () => {
    const currentPath = window.location.pathname.split('/').pop();
    const hasPageLinks = Array.from(navLinks).some(link => link.getAttribute('href')?.includes('.html'));

    if (hasPageLinks) {
        navLinks.forEach(link => link.classList.remove('active'));
        navLinks.forEach(link => {
            const href = link.getAttribute('href');
            if (href === currentPath || href === `./${currentPath}`) {
                link.classList.add('active');
            }
        });
        return;
    }

    const navbarHeight = document.querySelector('.navbar')?.offsetHeight || 90;
    const activeThreshold = navbarHeight + 80;
    const scrollPosition = window.scrollY + activeThreshold;
    let current = sections[0]?.getAttribute('id') || '';

    sections.forEach(section => {
        // Use the element's offsetTop (start of the element including its padding/border)
        const sectionTop = section.offsetTop;
        if (sectionTop <= scrollPosition) {
            current = section.getAttribute('id');
        }
    });

    const isAtBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
    if (isAtBottom) {
        current = sections[sections.length - 1]?.getAttribute('id') || current;
    }

    navLinks.forEach(link => {
        link.classList.remove('active');
        if (link.getAttribute('href') === `#${current}`) {
            link.classList.add('active');
        }
    });
};

window.addEventListener('scroll', updateActiveNav);
window.addEventListener('resize', updateActiveNav);
window.addEventListener('load', updateActiveNav);

const sectionOffsetOverrides = {
    tools: 0,
    work: 0,
};

const scrollToSection = (section) => {
    const navbarHeight = document.querySelector('.navbar')?.offsetHeight || 90;
    const sectionId = section.getAttribute('id');
    const extraOffset = sectionOffsetOverrides[sectionId] ?? 0;
    // Scroll to the element's top (includes padding inside the element box)
    const targetPosition = section.offsetTop - navbarHeight - extraOffset;
    window.scrollTo({ top: targetPosition, behavior: 'smooth' });
};

navLinks.forEach(link => {
    link.addEventListener('click', (e) => {
        const href = link.getAttribute('href');
        
        // If it's a page link (contains .html), allow normal navigation
        if (href.includes('.html')) {
            return; // Let the browser handle page navigation
        }
        
        // If it's an anchor link (starts with #), use smooth scroll
        if (href.startsWith('#')) {
            e.preventDefault();
            const targetId = href.substring(1);
            const targetSection = document.getElementById(targetId);
            if (targetSection) {
                scrollToSection(targetSection);
            }
        }
    });
});

// ============================================
// INTERSECTION OBSERVER FOR ANIMATIONS
// ============================================
const observerOptions = {
    threshold: 0.1,
    rootMargin: '0px 0px -100px 0px'
};

const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            entry.target.classList.add('fade-in', 'slide-up');
            observer.unobserve(entry.target);
        }
    });
}, observerOptions);

document.querySelectorAll('.project-card, .skill-category, .stat').forEach(el => {
    observer.observe(el);
});

// ============================================
// FORM HANDLING WITH BACKEND & RATE LIMITING
// ============================================
const contactForm = document.getElementById('contactForm');

contactForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const formData = new FormData(contactForm);
    const payload = Object.fromEntries(formData.entries());
    const btn = contactForm.querySelector('button[type="submit"]');
    const originalText = btn.textContent;
    
    try {
        btn.disabled = true;
        btn.textContent = 'Sending...';
        
        const response = await fetch('/api/contact', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(payload)
        });

        const data = await response.json();

        if (response.status === 429) {
            btn.textContent = 'Rate Limit Exceeded (Wait 1m)';
            alert(data.error || 'Too many requests. Please wait a minute before sending another message.');
            setTimeout(() => {
                btn.textContent = originalText;
                btn.disabled = false;
            }, 4000);
            return;
        }

        if (!response.ok) {
            throw new Error(data.error || 'Failed to send message.');
        }
        
        btn.textContent = 'Message Sent! ✓';
        contactForm.reset();
        
        setTimeout(() => {
            btn.textContent = originalText;
            btn.disabled = false;
        }, 3000);
    } catch (error) {
        btn.textContent = 'Error Sending';
        console.error('Contact Form Error:', error);
        setTimeout(() => {
            btn.textContent = originalText;
            btn.disabled = false;
        }, 3000);
    }
});

// ============================================
// PARALLAX EFFECT ON SCROLL
// ============================================
window.addEventListener('scroll', () => {
    const scrollY = window.scrollY;
    const parallaxElements = document.querySelectorAll('[data-parallax]');
    
    parallaxElements.forEach(el => {
        const offset = scrollY * 0.5;
        el.style.transform = `translateY(${offset}px)`;
    });
});

// ============================================
// RIPPLE EFFECT ON BUTTONS
// ============================================
document.querySelectorAll('.btn').forEach(button => {
    button.addEventListener('click', function(e) {
        const ripple = document.createElement('span');
        const rect = this.getBoundingClientRect();
        const size = Math.max(rect.width, rect.height);
        const x = e.clientX - rect.left - size / 2;
        const y = e.clientY - rect.top - size / 2;
        
        ripple.style.width = ripple.style.height = size + 'px';
        ripple.style.left = x + 'px';
        ripple.style.top = y + 'px';
        ripple.classList.add('ripple');
        
        this.appendChild(ripple);
        
        setTimeout(() => ripple.remove(), 600);
    });
});

// ============================================
// CURSOR TRACKING
// ============================================
const createSpotlight = () => {
    const spotlight = document.createElement('div');
    spotlight.style.cssText = `
        position: fixed;
        pointer-events: none;
        width: 200px;
        height: 200px;
        border-radius: 50%;
        background: radial-gradient(circle, rgba(0, 212, 255, 0.1) 0%, transparent 70%);
        z-index: 0;
        display: none;
    `;
    document.body.appendChild(spotlight);
    
    document.addEventListener('mousemove', (e) => {
        spotlight.style.display = 'block';
        spotlight.style.left = (e.clientX - 100) + 'px';
        spotlight.style.top = (e.clientY - 100) + 'px';
    });
    
    document.addEventListener('mouseleave', () => {
        spotlight.style.display = 'none';
    });
};

createSpotlight();

// ============================================
// TYPING ANIMATION
// ============================================
const animateTextOnScroll = (element, text) => {
    let index = 0;
    element.textContent = '';
    
    const type = () => {
        if (index < text.length) {
            element.textContent += text[index];
            index++;
            setTimeout(type, 50);
        }
    };
    
    const elementObserver = new IntersectionObserver((entries) => {
        if (entries[0].isIntersecting && element.textContent === '') {
            type();
            elementObserver.unobserve(element);
        }
    });
    
    elementObserver.observe(element);
};

// ============================================
// MOBILE MENU TOGGLE (removed invalid inline style block)
// ============================================
// The mobile menu creation logic was removed because inline style.cssText cannot include @media rules.
// Keep the nav responsive with CSS media queries instead.

// ============================================
// SCROLL REVEAL ANIMATION
// ============================================
const revealOnScroll = () => {
    const reveals = document.querySelectorAll('[data-reveal]');
    
    reveals.forEach(element => {
        const windowHeight = window.innerHeight;
        const elementTop = element.getBoundingClientRect().top;
        const elementVisible = 150;
        
        if (elementTop < windowHeight - elementVisible) {
            element.classList.add('revealed');
        }
    });
};

window.addEventListener('scroll', revealOnScroll);
revealOnScroll();

// ============================================
// PERFORMANCE: DEFER NON-CRITICAL SCRIPTS
// ============================================
const optimizePerformance = () => {
    // Load non-critical resources after page load
    window.addEventListener('load', () => {
        // Add any non-critical functionality here
    });
};

optimizePerformance();

// ============================================
// ACCESSIBILITY: FOCUS MANAGEMENT & KEYBOARD NAVIGATION
// ============================================
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
        document.activeElement.blur();
    }

    if (e.key === 'Tab') {
        document.body.classList.add('keyboard-nav');
    }
});

document.addEventListener('mousedown', () => {
    document.body.classList.remove('keyboard-nav');
});

console.log('✨ Portfolio loaded with premium animations and interactions');
