import React, { useEffect, useState } from 'react';
import { Trophy, Activity, Target, Shield, ChevronRight, Play } from 'lucide-react';
import './index.css';

function App() {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  return (
    <>
      <nav className="navbar">
        <a href="#" className="logo">VK.18</a>
        <div className="nav-links">
          <a href="#home">Home</a>
          <a href="#stats">Stats</a>
          <a href="#journey">Journey</a>
          <a href="#legacy">Legacy</a>
        </div>
      </nav>

      <section id="home" className="hero-section">
        <div className="hero-bg"></div>
        <div className={`hero-content ${mounted ? 'animate-fade-up' : ''}`}>
          <div className="hero-subtitle">
            <Trophy size={18} /> THE CHASE MASTER
          </div>
          <h1 className="hero-title">
            VIRAT <br />
            <span className="text-gradient">KOHLI</span>
          </h1>
          <p className="hero-description">
            Witness the journey of a modern-day cricket legend. Unmatched passion, incredible consistency, and a hunger for victory that defines an era.
          </p>
          <div className="hero-buttons">
            <a href="#stats" className="btn btn-primary">
              View Stats <ChevronRight size={18} />
            </a>
            <a href="#journey" className="btn btn-outline">
              <Play size={18} /> Watch Highlights
            </a>
          </div>
        </div>
        <div className={`hero-image-container delay-200 ${mounted ? 'animate-fade-up' : ''}`}>
          {/* Using a highly stylized abstract representation since image generation is restricted */}
          <div style={{
            width: '100%',
            height: '500px',
            background: 'linear-gradient(135deg, rgba(0,90,156,0.8) 0%, rgba(20,20,20,0) 100%)',
            borderRadius: '20px',
            border: '1px solid rgba(255,255,255,0.1)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            position: 'relative',
            overflow: 'hidden',
            boxShadow: '0 20px 50px rgba(0,0,0,0.5)'
          }}>
            <h1 style={{
              fontSize: '15rem',
              fontFamily: '"Oswald", sans-serif',
              color: 'rgba(255,255,255,0.03)',
              position: 'absolute',
              top: '50%',
              left: '50%',
              transform: 'translate(-50%, -50%)',
              whiteSpace: 'nowrap',
              userSelect: 'none'
            }}>18</h1>
            <div style={{
              position: 'absolute',
              width: '200px',
              height: '200px',
              background: 'var(--accent)',
              borderRadius: '50%',
              filter: 'blur(100px)',
              opacity: '0.2',
              top: '20%',
              right: '20%'
            }}></div>
            <Target size={150} color="var(--accent)" strokeWidth={1} style={{ opacity: 0.5 }} />
          </div>
        </div>
      </section>

      <section id="stats" className="stats-section">
        <div className="section-header">
          <h2 className="section-title">Career <span className="text-gradient">Highlights</span></h2>
          <p className="section-subtitle">A glimpse into the extraordinary numbers that define the King of modern cricket.</p>
        </div>
        
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-icon">
              <Trophy size={24} />
            </div>
            <div className="stat-value">80+</div>
            <div className="stat-label">International Centuries</div>
          </div>
          
          <div className="stat-card">
            <div className="stat-icon">
              <Activity size={24} />
            </div>
            <div className="stat-value">26k+</div>
            <div className="stat-label">International Runs</div>
          </div>
          
          <div className="stat-card">
            <div className="stat-icon">
              <Target size={24} />
            </div>
            <div className="stat-value">53.5+</div>
            <div className="stat-label">Career Average</div>
          </div>
          
          <div className="stat-card">
            <div className="stat-icon">
              <Shield size={24} />
            </div>
            <div className="stat-value">7</div>
            <div className="stat-label">Player of the Tournament</div>
          </div>
        </div>
      </section>

      <section id="journey" className="career-section">
        <div className="section-header">
          <h2 className="section-title">The <span className="text-gradient">Journey</span></h2>
          <p className="section-subtitle">From a promising youngster in Delhi to the pinnacle of world cricket.</p>
        </div>
        
        <div className="timeline">
          <div className="timeline-item">
            <div className="timeline-dot"></div>
            <div className="timeline-content">
              <div className="timeline-year">2008</div>
              <h3 className="timeline-title">U-19 World Cup Glory & ODI Debut</h3>
              <p className="timeline-desc">Led India to the U-19 World Cup victory and subsequently made his senior ODI debut against Sri Lanka.</p>
            </div>
          </div>
          
          <div className="timeline-item">
            <div className="timeline-dot"></div>
            <div className="timeline-content">
              <div className="timeline-year">2011</div>
              <h3 className="timeline-title">World Cup Winner & Test Debut</h3>
              <p className="timeline-desc">Played a crucial role in India's 2011 World Cup triumph on home soil and made his Test debut against West Indies.</p>
            </div>
          </div>
          
          <div className="timeline-item">
            <div className="timeline-dot"></div>
            <div className="timeline-content">
              <div className="timeline-year">2014</div>
              <h3 className="timeline-title">Test Captaincy</h3>
              <p className="timeline-desc">Took over the Test captaincy during the Australia tour, marking the beginning of India's most successful era in Test cricket.</p>
            </div>
          </div>

          <div className="timeline-item">
            <div className="timeline-dot"></div>
            <div className="timeline-content">
              <div className="timeline-year">2023</div>
              <h3 className="timeline-title">World Cup Record & 50th ODI Ton</h3>
              <p className="timeline-desc">Surpassed Sachin Tendulkar's record by scoring his 50th ODI century and finished as the highest run-scorer in the 2023 World Cup.</p>
            </div>
          </div>
          
          <div className="timeline-item">
            <div className="timeline-dot"></div>
            <div className="timeline-content">
              <div className="timeline-year">2024</div>
              <h3 className="timeline-title">T20 World Cup Champion</h3>
              <p className="timeline-desc">Played a match-winning knock in the final to lead India to T20 World Cup glory, followed by his retirement from the format on a high.</p>
            </div>
          </div>
        </div>
      </section>

      <footer>
        <div className="social-links">
          <a href="#" className="social-icon">
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="20" height="20" x="2" y="2" rx="5" ry="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" x2="17.51" y1="6.5" y2="6.5"/></svg>
          </a>
          <a href="#" className="social-icon">
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 4s-.7 2.1-2 3.4c1.6 10-9.4 17.3-18 11.6 2.2.1 4.4-.6 6-2C3 15.5.5 9.6 3 5c2.2 2.6 5.6 4.1 9 4-.9-4.2 4-6.6 7-3.8 1.1 0 3-1.2 3-1.2z"/></svg>
          </a>
        </div>
        <p className="footer-text">© {new Date().getFullYear()} Virat Kohli Tribute. For demonstration purposes.</p>
      </footer>
    </>
  );
}

export default App;
