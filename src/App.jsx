import React, { useEffect, useState, useRef } from 'react';
import { Trophy, Activity, Target, Shield, ChevronRight, Play, Lock, LogOut, Upload, Image, MessageSquare, Send, X } from 'lucide-react';
import './index.css';
import { generateChatResponse } from './gemini';
import { auth, db, storage } from './firebase';
import { 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  signOut, 
  onAuthStateChanged, 
  updateProfile 
} from 'firebase/auth';
import { 
  collection, 
  addDoc, 
  onSnapshot, 
  query, 
  orderBy, 
  serverTimestamp 
} from 'firebase/firestore';
import { ref, uploadBytesResumable, getDownloadURL } from 'firebase/storage';

function App() {
  const [mounted, setMounted] = useState(false);

  // Authentication state
  const [user, setUser] = useState(null);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authMode, setAuthMode] = useState('login'); // 'login' or 'signup'
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authName, setAuthName] = useState('');
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  // Fan Corner / Tributes state
  const [tributes, setTributes] = useState([]);
  const [tributesLoading, setTributesLoading] = useState(true);
  const [tributeText, setTributeText] = useState('');
  const [uploadFile, setUploadFile] = useState(null);
  const [uploadPreview, setUploadPreview] = useState('');
  const [uploadProgress, setUploadProgress] = useState(0);
  const [submittingTribute, setSubmittingTribute] = useState(false);

  // Chatbot state
  const [chatOpen, setChatOpen] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const [chatMessages, setChatMessages] = useState([
    {
      role: 'model',
      parts: [{ text: "Hello! I'm your Kohli Fan Bot. 👑 Ask me anything about the Chase Master, his centuries, IPL records, or career milestones!" }]
    }
  ]);

  const chatbotBodyRef = useRef(null);
  const suggestions = [
    "What is Virat's career average?",
    "How many centuries does he have?",
    "Tell me about his jersey number 18",
    "What is his IPL team?"
  ];

  useEffect(() => {
    if (chatbotBodyRef.current) {
      chatbotBodyRef.current.scrollTop = chatbotBodyRef.current.scrollHeight;
    }
  }, [chatMessages, chatOpen]);

  const handleChatSend = async (textToSend) => {
    const queryText = textToSend || chatInput;
    if (!queryText.trim() || chatLoading) return;

    // Clear input if sending from input field
    if (!textToSend) setChatInput('');
    
    // Add user message to history
    const updatedMessages = [
      ...chatMessages,
      { role: 'user', parts: [{ text: queryText }] }
    ];
    setChatMessages(updatedMessages);
    setChatLoading(true);

    try {
      const response = await generateChatResponse(updatedMessages);
      setChatMessages(prev => [
        ...prev,
        { role: 'model', parts: [{ text: response }] }
      ]);
    } catch (err) {
      console.error(err);
      setChatMessages(prev => [
        ...prev,
        { role: 'model', parts: [{ text: "Sorry, I'm having trouble connecting right now. Please try again in a moment!" }] }
      ]);
    } finally {
      setChatLoading(false);
    }
  };

  useEffect(() => {
    setMounted(true);
    
    // Listen for auth state changes
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
    });
    
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    // Listen for Firestore tributes updates in real-time
    const q = query(collection(db, 'tributes'), orderBy('createdAt', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const list = [];
      snapshot.forEach((doc) => {
        list.push({ id: doc.id, ...doc.data() });
      });
      setTributes(list);
      setTributesLoading(false);
    }, (error) => {
      console.error("Error loading tributes:", error);
      setTributesLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    setAuthError('');
    setAuthLoading(true);

    try {
      if (authMode === 'login') {
        await signInWithEmailAndPassword(auth, authEmail, authPassword);
        setShowAuthModal(false);
        resetAuthForm();
      } else {
        if (!authName.trim()) {
          throw new Error("Display Name is required.");
        }
        const userCred = await createUserWithEmailAndPassword(auth, authEmail, authPassword);
        await updateProfile(userCred.user, {
          displayName: authName
        });
        // Force update local user state
        setUser({ ...userCred.user, displayName: authName });
        setShowAuthModal(false);
        resetAuthForm();
      }
    } catch (err) {
      // Clean up firebase error messages
      let message = err.message;
      if (message.includes("auth/invalid-credential")) {
        message = "Invalid email or password.";
      } else if (message.includes("auth/email-already-in-use")) {
        message = "This email is already registered.";
      } else if (message.includes("auth/weak-password")) {
        message = "Password should be at least 6 characters.";
      } else {
        message = message.replace("Firebase: ", "");
      }
      setAuthError(message);
    } finally {
      setAuthLoading(false);
    }
  };

  const resetAuthForm = () => {
    setAuthEmail('');
    setAuthPassword('');
    setAuthName('');
    setAuthError('');
  };

  const handleSignOut = () => {
    signOut(auth);
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        alert("File size exceeds 5MB limit.");
        return;
      }
      setUploadFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setUploadPreview(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleTributeSubmit = async (e) => {
    e.preventDefault();
    if (!tributeText.trim()) return;
    if (!user) return;

    setSubmittingTribute(true);
    setUploadProgress(0);

    try {
      let imageUrl = '';
      
      if (uploadFile) {
        const fileExtension = uploadFile.name.split('.').pop();
        const fileName = `tributes/${Date.now()}_${Math.random().toString(36).substring(2, 8)}.${fileExtension}`;
        const storageRef = ref(storage, fileName);
        const uploadTask = uploadBytesResumable(storageRef, uploadFile);
        
        await new Promise((resolve, reject) => {
          uploadTask.on('state_changed', 
            (snapshot) => {
              const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
              setUploadProgress(Math.round(progress));
            }, 
            (error) => {
              reject(error);
            }, 
            async () => {
              imageUrl = await getDownloadURL(uploadTask.snapshot.ref);
              resolve();
            }
          );
        });
      }

      await addDoc(collection(db, 'tributes'), {
        userId: user.uid,
        authorName: user.displayName || user.email.split('@')[0],
        message: tributeText,
        imageUrl: imageUrl,
        createdAt: serverTimestamp()
      });

      setTributeText('');
      setUploadFile(null);
      setUploadPreview('');
      setUploadProgress(0);
    } catch (err) {
      console.error("Error submitting tribute:", err);
      alert("Failed to submit your tribute: " + err.message);
    } finally {
      setSubmittingTribute(false);
    }
  };

  return (
    <>
      <nav className="navbar">
        <a href="#" className="logo">rion69</a>
        <div className="nav-links">
          <a href="#home">Home</a>
          <a href="#stats">Stats</a>
          <a href="#journey">Journey</a>
          <a href="#fan-corner">Fan Corner</a>
        </div>
        <div className="nav-right">
          {user ? (
            <div className="nav-user">
              <div className="user-avatar">
                {user.displayName ? user.displayName.charAt(0).toUpperCase() : user.email.charAt(0).toUpperCase()}
              </div>
              <span className="user-name">{user.displayName || user.email.split('@')[0]}</span>
              <button onClick={handleSignOut} className="btn btn-outline btn-nav-auth" title="Sign Out">
                <LogOut size={16} />
              </button>
            </div>
          ) : (
            <button onClick={() => { setAuthMode('login'); setShowAuthModal(true); }} className="btn btn-primary btn-nav-auth">
              Join Fan Corner
            </button>
          )}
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

      {/* Fan Corner Section */}
      <section id="fan-corner" className="fan-corner-section">
        <div className="section-header">
          <h2 className="section-title">Fan <span className="text-gradient">Corner</span></h2>
          <p className="section-subtitle">Join the community. Leave a message, share fan art, and connect with other Kohli fans.</p>
        </div>

        <div className="fan-corner-grid">
          {/* Submission Form */}
          <div className="fan-form-card">
            {!user && (
              <div className="lock-overlay">
                <Lock size={40} color="var(--accent)" />
                <h3 className="lock-title">Exclusive Area</h3>
                <p className="lock-desc">Please log in or sign up to leave a message and upload photos to the Tribute Wall.</p>
                <button onClick={() => { setAuthMode('signup'); setShowAuthModal(true); }} className="btn btn-primary">
                  Sign Up Now
                </button>
              </div>
            )}

            <h3 style={{ fontFamily: '"Oswald", sans-serif', fontSize: '1.5rem', marginBottom: '1.5rem' }}>Write a Tribute</h3>
            <form onSubmit={handleTributeSubmit} className="auth-form">
              <div className="form-group">
                <label className="form-label" htmlFor="tribute-message">Your Message</label>
                <textarea
                  id="tribute-message"
                  className="form-input textarea-input"
                  placeholder="Share your thoughts on Virat Kohli's legacy..."
                  value={tributeText}
                  onChange={(e) => setTributeText(e.target.value)}
                  required
                  disabled={submittingTribute}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Upload Fan Art / Image</label>
                {!uploadPreview ? (
                  <label className="upload-zone">
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleFileChange}
                      style={{ display: 'none' }}
                      disabled={submittingTribute}
                    />
                    <Upload size={28} className="upload-zone-icon" />
                    <span style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>
                      Click to upload an image (Max 5MB)
                    </span>
                  </label>
                ) : (
                  <div className="image-preview-container">
                    <img src={uploadPreview} alt="Preview" className="image-preview" />
                    <button
                      type="button"
                      className="remove-preview-btn"
                      onClick={() => { setUploadFile(null); setUploadPreview(''); }}
                      disabled={submittingTribute}
                    >
                      ×
                    </button>
                  </div>
                )}
              </div>

              {submittingTribute && uploadProgress > 0 && (
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                    <span>Uploading image...</span>
                    <span>{uploadProgress}%</span>
                  </div>
                  <div className="progress-container">
                    <div className="progress-bar-fill" style={{ width: `${uploadProgress}%` }}></div>
                  </div>
                </div>
              )}

              <button
                type="submit"
                className="btn btn-primary"
                disabled={submittingTribute || !tributeText.trim()}
                style={{ justifyContent: 'center', marginTop: '0.5rem' }}
              >
                {submittingTribute ? (
                  <>
                    <span className="spinner"></span> Submitting...
                  </>
                ) : (
                  'Post Tribute'
                )}
              </button>
            </form>
          </div>

          {/* Tributes Feed */}
          <div>
            <h3 style={{ fontFamily: '"Oswald", sans-serif', fontSize: '1.5rem', marginBottom: '1.5rem' }}>Tribute Wall</h3>
            
            {tributesLoading ? (
              <div style={{ textAlign: 'center', padding: '4rem' }}>
                <span className="spinner" style={{ width: '40px', height: '40px', borderWidth: '4px' }}></span>
                <p style={{ marginTop: '1rem', color: 'var(--text-muted)' }}>Loading messages...</p>
              </div>
            ) : tributes.length === 0 ? (
              <div className="no-tributes">
                <Image size={32} style={{ marginBottom: '1rem', opacity: 0.5 }} />
                <p>No tributes yet. Be the first to write something!</p>
              </div>
            ) : (
              <div className="tributes-feed">
                {tributes.map((trib) => (
                  <div key={trib.id} className="tribute-card">
                    <div className="tribute-header">
                      <div className="tribute-author">
                        <div className="user-avatar" style={{ border: '1px solid rgba(255,255,255,0.1)', background: 'rgba(0, 90, 156, 0.4)' }}>
                          {trib.authorName.charAt(0).toUpperCase()}
                        </div>
                        <span style={{ fontWeight: '600' }}>{trib.authorName}</span>
                      </div>
                      <span className="tribute-date">
                        {trib.createdAt ? new Date(trib.createdAt.seconds * 1000).toLocaleDateString() : 'Just now'}
                      </span>
                    </div>
                    
                    <p className="tribute-text">{trib.message}</p>
                    
                    {trib.imageUrl && (
                      <div className="tribute-img-wrapper">
                        <img src={trib.imageUrl} alt="Fan tribute" className="tribute-img" loading="lazy" />
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Authentication Modal */}
      {showAuthModal && (
        <div className="modal-overlay" onClick={() => { if (!authLoading) setShowAuthModal(false); }}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <button className="modal-close" onClick={() => setShowAuthModal(false)} disabled={authLoading}>
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" x2="6" y1="6" y2="18" /><line x1="6" x2="18" y1="6" y2="18" /></svg>
            </button>
            
            <h2 className="modal-title">
              {authMode === 'login' ? 'Welcome Back' : 'Join the Club'}
            </h2>
            <p className="modal-subtitle">
              {authMode === 'login' ? 'Log in to write a message on the Tribute Wall' : 'Sign up to share your favorite Kohli moments'}
            </p>

            {authError && (
              <div className="error-banner" style={{ marginBottom: '1.5rem' }}>
                {authError}
              </div>
            )}

            <form onSubmit={handleAuthSubmit} className="auth-form">
              {authMode === 'signup' && (
                <div className="form-group">
                  <label className="form-label" htmlFor="auth-name">Display Name</label>
                  <input
                    id="auth-name"
                    type="text"
                    className="form-input"
                    placeholder="Virat Fan"
                    value={authName}
                    onChange={(e) => setAuthName(e.target.value)}
                    required={authMode === 'signup'}
                    disabled={authLoading}
                  />
                </div>
              )}

              <div className="form-group">
                <label className="form-label" htmlFor="auth-email">Email Address</label>
                <input
                  id="auth-email"
                  type="email"
                  className="form-input"
                  placeholder="fan@kohli.com"
                  value={authEmail}
                  onChange={(e) => setAuthEmail(e.target.value)}
                  required
                  disabled={authLoading}
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="auth-password">Password</label>
                <input
                  id="auth-password"
                  type="password"
                  className="form-input"
                  placeholder="••••••••"
                  value={authPassword}
                  onChange={(e) => setAuthPassword(e.target.value)}
                  required
                  disabled={authLoading}
                />
              </div>

              <button
                type="submit"
                className="btn btn-primary"
                disabled={authLoading}
                style={{ justifyContent: 'center', marginTop: '1rem' }}
              >
                {authLoading ? (
                  <>
                    <span className="spinner"></span> Processing...
                  </>
                ) : (
                  authMode === 'login' ? 'Log In' : 'Sign Up'
                )}
              </button>
            </form>

            <div className="auth-toggle">
              {authMode === 'login' ? (
                <>
                  New to Fan Corner?
                  <button 
                    onClick={() => { setAuthMode('signup'); setAuthError(''); }} 
                    className="auth-toggle-btn"
                    disabled={authLoading}
                  >
                    Create an account
                  </button>
                </>
              ) : (
                <>
                  Already have an account?
                  <button 
                    onClick={() => { setAuthMode('login'); setAuthError(''); }} 
                    className="auth-toggle-btn"
                    disabled={authLoading}
                  >
                    Log In
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Floating Chatbot Widget */}
      <div className="chatbot-container">
        {chatOpen && (
          <div className="chatbot-card">
            <div className="chatbot-header">
              <div className="chatbot-bot-info">
                <div className="chatbot-avatar">VK</div>
                <div className="chatbot-status">
                  <span className="chatbot-name">King's Helper</span>
                  <span className="chatbot-online">Online</span>
                </div>
              </div>
              <button className="modal-close" style={{ position: 'static', padding: '0.4rem' }} onClick={() => setChatOpen(false)}>
                <X size={18} />
              </button>
            </div>

            <div className="chatbot-body" ref={chatbotBodyRef}>
              {chatMessages.map((msg, index) => (
                <div key={index} className={`chat-message ${msg.role === 'model' ? 'bot' : 'user'}`}>
                  {msg.parts[0].text.split('\n').map((para, i) => {
                    if (para.trim().startsWith('- ') || para.trim().startsWith('* ')) {
                      return <li key={i} style={{ marginLeft: '1rem', listStyleType: 'disc' }}>{para.trim().substring(2)}</li>;
                    }
                    return <p key={i} style={{ margin: para.trim() === '' ? '0.5rem 0' : '0' }}>{para}</p>;
                  })}
                </div>
              ))}
              {chatLoading && (
                <div className="typing-indicator chat-message bot">
                  <div className="typing-dot"></div>
                  <div className="typing-dot"></div>
                  <div className="typing-dot"></div>
                </div>
              )}
            </div>

            <div className="chatbot-suggestions">
              {suggestions.map((sug, i) => (
                <button key={i} className="suggestion-chip" onClick={() => handleChatSend(sug)} disabled={chatLoading}>
                  {sug}
                </button>
              ))}
            </div>

            <div className="chatbot-footer">
              <form onSubmit={(e) => { e.preventDefault(); handleChatSend(); }} className="chat-input-form">
                <input
                  type="text"
                  placeholder="Ask about Virat Kohli..."
                  className="chat-input"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  disabled={chatLoading}
                />
                <button type="submit" className="chat-send-btn" disabled={chatLoading || !chatInput.trim()}>
                  <Send size={16} />
                </button>
              </form>
            </div>
          </div>
        )}

        <button className={`chatbot-fab ${chatOpen ? 'active' : ''}`} onClick={() => setChatOpen(!chatOpen)}>
          {chatOpen ? <X size={24} /> : <MessageSquare size={24} />}
        </button>
      </div>

      <footer>
        <div className="social-links">
          <a href="#" className="social-icon">
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="20" height="20" x="2" y="2" rx="5" ry="5" /><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" /><line x1="17.5" x2="17.51" y1="6.5" y2="6.5" /></svg>
          </a>
          <a href="#" className="social-icon">
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 4s-.7 2.1-2 3.4c1.6 10-9.4 17.3-18 11.6 2.2.1 4.4-.6 6-2C3 15.5.5 9.6 3 5c2.2 2.6 5.6 4.1 9 4-.9-4.2 4-6.6 7-3.8 1.1 0 3-1.2 3-1.2z" /></svg>
          </a>
        </div>
        <p className="footer-text">© {new Date().getFullYear()} Virat Kohli Tribute. For demonstration purposes.</p>
      </footer>
    </>
  );
}

export default App;
