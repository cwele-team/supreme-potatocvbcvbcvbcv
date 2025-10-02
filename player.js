document.addEventListener('DOMContentLoaded', () => {
      console.log('=== PLAYER.JS STARTING ===');

      // Load movies first, then initialize player
      async function loadMoviesAndInitializePlayer() {
        console.log('Loading movies for player...');

        // Load movies from database if not already loaded
        if (!window.movies || window.movies.length === 0) {
          try {
            console.log('🎬 Loading movies from database...');
            const response = await fetch('movies_api.php');

            if (!response.ok) {
              throw new Error(`HTTP error! status: ${response.status}`);
            }

            const data = await response.json();

            if (data.success && data.movies) {
              window.movies = data.movies;
              console.log(`✅ Loaded ${data.movies.length} movies from database`);
            } else {
              throw new Error(data.error || 'Failed to load movies');
            }
          } catch (error) {
            console.error('❌ Error loading movies from database:', error);
            // Show error message to user
            const videoWrapper = document.querySelector('.video-player');
            if (videoWrapper) {
              videoWrapper.innerHTML = `
          <div class="video-unavailable error">
  <i data-lucide="wifi-off"></i>
  <h3>Błąd ładowania filmów</h3>
  <p>Nie udało się załadować danych filmów z bazy danych</p>
  <p>Błąd: ${error.message}</p>
  <button onclick="window.location.reload()" class="btn btn-primary">
    <i data-lucide="refresh-cw"></i>
    <span>Spróbuj ponownie</span>
  </button>
</div>

              `;
              lucide.createIcons();
            }
            return;
          }
        }

        // Now initialize the player
        initializePlayer();
      }

      // Initialize video player with MediaDelivery embed
      function initializePlayer() {
        console.log('Starting MediaDelivery embed player initialization...');

        // Function to check user authentication with multiple methods
        function getCurrentUser() {
          console.log('🔍 Checking user authentication...');

          // Method 1: Use session object from shared.js
          if (
            typeof session !== 'undefined' &&
            typeof session.get === 'function'
          ) {
            const sessionUser = session.get();
            console.log('📋 Method 1 - session.get():', sessionUser);
            if (sessionUser && sessionUser.id) {
              console.log('✅ User found via session.get()');
              return sessionUser;
            }
          } else {
            console.log('❌ session object not available');
          }

          // Method 2: Direct cookie parsing
          console.log('🔍 Trying direct cookie parsing...');
          const cookies = document.cookie.split(';');
          console.log('🍪 All cookies:', cookies);

          let wfoSessionCookie = null;
          for (let cookie of cookies) {
            const trimmed = cookie.trim();
            if (trimmed.startsWith('wfo_session=')) {
              wfoSessionCookie = trimmed.substring('wfo_session='.length);
              break;
            }
          }

          if (wfoSessionCookie) {
            try {
              const user = JSON.parse(
                decodeURIComponent(
                  decodeURIComponent(decodeURIComponent(wfoSessionCookie))
                )
              );
              console.log('✅ User found via cookie parsing:', user);
              if (user && user.id) {
                return user;
              }
            } catch (e) {
              console.log('❌ Cookie parsing failed:', e.message);
            }
          }

          console.log('❌ No valid user found');
          return null;
        }

        // Get current user
        const currentUser = getCurrentUser();
        console.log('🎯 FINAL RESULT - currentUser:', currentUser);

        // Function to create MediaDelivery embed iframe
        function createVideoEmbed(embedUrl, movieTitle) {
          const videoWrapper = document.querySelector('.video-player');

          if (!videoWrapper) {
            console.error('❌ Video wrapper not found');
            return;
          }

          // Replace video element with iframe
         videoWrapper.innerHTML = `
  <div class="embed-container">
    <iframe src="${embedUrl}" title="${movieTitle}" allowfullscreen></iframe>
  </div>
`;


          console.log('✅ MediaDelivery embed created successfully');
        }

        // Function to show loading state
        function showLoadingState() {
          const videoWrapper = document.querySelector('.video-player');
         videoWrapper.innerHTML = `
  <div class="video-loading">
    <div>
      <i data-lucide="loader"></i>
      <p>Ładowanie odtwarzacza...</p>
    </div>
  </div>
`;

          lucide.createIcons();
        }

        // Get movie ID from URL parameters
        const urlParams = new URLSearchParams(window.location.search);
        const movieId = urlParams.get('id');
        console.log('🎬 Movie ID from URL:', movieId);

        if (!movieId) {
          console.log('❌ No movie ID provided in URL');
          const videoWrapper = document.querySelector('.video-player');
          videoWrapper.innerHTML = `
            <div class="video-unavailable error">
  <i data-lucide="alert-circle"></i>
  <h3>Brak ID filmu</h3>
  <p>Nie podano ID filmu w adresie URL</p>
  <a href="Filmy.php" class="btn btn-primary">
    <i data-lucide="arrow-left"></i>
    <span>Powrót do filmów</span>
  </a>
</div>

          `;
          lucide.createIcons();
          return;
        }

        // Validate that movieId is a valid integer from database
        const movieIdInt = parseInt(movieId);
        if (isNaN(movieIdInt) || movieIdInt <= 0) {
          console.log('❌ Invalid movie ID format:', movieId);
          const videoWrapper = document.querySelector('.video-player');
          videoWrapper.innerHTML = `
          <div class="video-unavailable error">
  <i data-lucide="alert-circle"></i>
  <h3>Nieprawidłowe ID filmu</h3>
  <p>ID filmu musi być liczbą całkowitą</p>
  <a href="Filmy.php" class="btn btn-primary">
    <i data-lucide="arrow-left"></i>
    <span>Powrót do filmów</span>
  </a>
</div>

          `;
          lucide.createIcons();
          return;
        }

        // Make sure we have access to movies array
        const moviesArray = window.movies || [];
        console.log('🎬 Available movies count:', moviesArray.length);
        console.log('🎬 Looking for movie with database ID:', movieIdInt);

        // Find movie in our movies array by database ID
        const movie = moviesArray.find(m => m.id === movieIdInt);
        console.log('🎬 Movie details:', movie);

        if (movie) {
          // Update page content with movie details
          document.title = `${movie.title} - WFO`;
          document.getElementById('movieTitle').textContent = movie.title;
          document.getElementById('movieTitle').setAttribute('id', 'video-title'); // Update ID for aria-labelledby
          document.getElementById('movieRating').textContent = movie.rating;
          document.getElementById('movieYear').textContent = movie.year;
          document.getElementById('movieGenre').textContent = movie.genre;
          document.getElementById('movieDescription').textContent =
            movie.description;

          const movieAuthorsElement = document.getElementById('movieAuthors');
          if (movieAuthorsElement) {
            movieAuthorsElement.textContent = movie.authors ? `Autorzy: ${movie.authors}` : 'Autorzy: N/A';
          }


          console.log('🔐 Checking authentication for movie access...');
          console.log(
            '👤 Current user state:',
            currentUser ? 'LOGGED IN' : 'NOT LOGGED IN'
          );

          // Check if user is logged in first
          if (!currentUser || !currentUser.id) {
            console.log(
              '❌ User not authenticated - showing login required message'
            );
            const videoWrapper = document.querySelector('.video-player');
            videoWrapper.innerHTML = `
                    <div class="video-unavailable warning">
  <i data-lucide="user-x"></i>
  <h3>Wymagane logowanie</h3>
  <p>Aby obejrzeć ten film, musisz się zalogować.</p>
  <div class="auth-buttons">
    <a href="Logowanie.html" class="btn btn-primary">
      <i data-lucide="log-in"></i>
      <span>Zaloguj się</span>
    </a>
    <a href="index.php" class="btn btn-secondary">
      <i data-lucide="home"></i>
      <span>Powrót do strony głównej</span>
    </a>
  </div>
</div>

                `;
            lucide.createIcons();
            return;
          }

          console.log('✅ User is authenticated, checking license...');
          // Check if user has license for this movie
          const userId = currentUser.id;
          console.log('👤 User ID for license check:', userId);

          // Function to check movie license using PHP
          async function checkMovieLicense(userId, movieId) {
            try {
              console.log(
                `📞 Calling license check API for user ${userId}, movie ${movieId}`
              );
              const response = await fetch(`check_license.php?id=${movieId}`);
              const data = await response.json();
              console.log('📋 License check response:', data);
              return data.hasLicense;
            } catch (error) {
              console.error('❌ Error checking movie license:', error);
              // If there's an error checking license, deny access
              return false;
            }
          }

          // Check movie license
          const licenseCheckPromise = checkMovieLicense(userId, movieId);

          licenseCheckPromise.then((hasLicense) => {
            console.log(
              '🎫 License check result:',
              hasLicense ? 'HAS LICENSE' : 'NO LICENSE'
            );

            if (hasLicense) {
              console.log('✅ User has license - setting up player');

              // Show loading state
              showLoadingState();

              // Generate embed URL with secure token
              console.log('🎥 Generating secure embed URL for database movie ID:', movieIdInt);

              fetch(`generate_video_token.php?movieId=${movieIdInt}`)
                .then(response => response.json())
                .then(data => {
                  if (data.success) {
                    console.log('✅ Embed URL generated:', data.embedUrl);
                    console.log('🔐 Token expires at:', data.expiresAt);

                    // Create embed iframe
                    createVideoEmbed(data.embedUrl, movie.title);

                    // Show token expiration warning after 45 seconds (15 seconds before expiry)
                    setTimeout(() => {
                      const notification = document.createElement('div');
                     notification.className = 'token-expiry-warning';
notification.innerHTML = `
  <div style="display: flex; align-items: center; gap: 0.5rem;">
    <i data-lucide="clock"></i>
    <span>Token wygasa za 15 sekund. Odśwież stronę, aby kontynuować.</span>
  </div>
`;

                      notification.setAttribute('role', 'alert');
                      notification.setAttribute('aria-live', 'assertive');
                      notification.innerHTML = `
                        <div style="display: flex; align-items: center; gap: 0.5rem;">
                          <i data-lucide="clock" style="width: 20px; height: 20px;" aria-hidden="true"></i>
                          <span>Token wygasa za 15 sekund. Odśwież stronę, aby kontynuować.</span>
                        </div>
                      `;
                      document.body.appendChild(notification);
                      lucide.createIcons();

                      // Auto remove after 10 seconds
                      setTimeout(() => {
                        if (notification.parentNode) {
                          notification.remove();
                        }
                      }, 10000);
                    }, 45000); // 45 seconds

                  } else {
                    console.error('❌ Failed to generate embed URL:', data.error);
                    const videoWrapper = document.querySelector('.video-player');
                    videoWrapper.innerHTML = `
                     <div class="video-unavailable error">
  <i data-lucide="alert-circle"></i>
  <h3>Błąd odtwarzacza</h3>
  <p>Nie udało się załadować odtwarzacza dla filmu "${movie.title}"</p>
  <p>Błąd: ${data.error}</p>
  <button onclick="window.location.reload()" class="btn btn-primary">
    <i data-lucide="refresh-cw"></i>
    <span>Spróbuj ponownie</span>
  </button>
</div>

                    `;
                    lucide.createIcons();
                  }
                })
                .catch(error => {
                  console.error('❌ Error fetching embed URL:', error);
                  const videoWrapper = document.querySelector('.video-player');
                  videoWrapper.innerHTML = `
                   <div class="video-unavailable error">
  <i data-lucide="wifi-off"></i>
  <h3>Błąd połączenia</h3>
  <p>Nie udało się połączyć z serwerem</p>
  <p>Sprawdź połączenie internetowe i spróbuj ponownie</p>
  <button onclick="window.location.reload()" class="btn btn-primary">
    <i data-lucide="refresh-cw"></i>
    <span>Spróbuj ponownie</span>
  </button>
</div>

                  `;
                  lucide.createIcons();
                });
            } else {
              console.log(
                '❌ User needs to purchase license - showing payment options'
              );
              // Show payment required message and button
              const videoWrapper = document.querySelector('.video-player');
              videoWrapper.innerHTML = `
                       <div class="video-unavailable warning">
  <i data-lucide="lock"></i>
  <h3>Brak licencji</h3>
  <p>Aby obejrzeć film "<strong>${movie.title}</strong>", musisz wykupić dostęp.</p>
  <p>Film jest dostępny w ramach płatnej subskrypcji.</p>
  <div class="payment-options">
    <button class="btn btn-primary" id="purchaseButton">
      <i data-lucide="credit-card"></i>
      <span>Wykup dostęp</span>
    </button>
    <button class="btn btn-secondary" onclick="window.location.href='Filmy.php'">
      <i data-lucide="arrow-left"></i>
      <span>Powrót do filmów</span>
    </button>
    <a href="biuro_licencyjne.php" class="btn btn-primary">
      Zgłoś się po licencję
    </a>
  </div>
</div>

                    `;

              // Add event listener to the purchase button
              const purchaseButton = document.getElementById('purchaseButton');
              if (purchaseButton) {
                purchaseButton.addEventListener('click', () => {
                  console.log('💸 Purchase button clicked');
                  
                  // Use the validated database movie ID
                  console.log('Using database movie ID:', movieIdInt);
                  
                  // Create form and submit to startPaymentExample.php
                  const form = document.createElement('form');
                  form.action = 'startPaymentExample.php';
                  form.method = 'POST';
                  form.style.display = 'none';

                  const movieIdInput = document.createElement('input');
                  movieIdInput.type = 'hidden';
                  movieIdInput.name = 'movieId';
                  movieIdInput.value = movieIdInt;
                  form.appendChild(movieIdInput);

                  document.body.appendChild(form);
                  form.submit();
                });
              }

              console.log('💳 Payment options displayed');
            }
            lucide.createIcons();
          });
        } else {
          // Show error message if movie not found
          console.log('❌ Movie not found for database ID:', movieIdInt);
          console.log('Available movie IDs:', moviesArray.map(m => m.id));
          const videoWrapper = document.querySelector('.video-player');
          videoWrapper.innerHTML = `
               <div class="video-unavailable error">
  <i data-lucide="search-x"></i>
  <h3>Film nie został znaleziony</h3>
  <p>Nie znaleziono filmu o ID: <strong>${movieIdInt}</strong></p>
  <p>Dostępne filmy: ${moviesArray.length}</p>
  <div class="auth-buttons">
    <a href="Filmy.php" class="btn btn-primary">
      <i data-lucide="film"></i>
      <span>Zobacz wszystkie filmy</span>
    </a>
    <a href="index.php" class="btn btn-secondary">
      <i data-lucide="home"></i>
      <span>Strona główna</span>
    </a>
  </div>
</div>

            `;
        }

        // Initialize Lucide icons
        lucide.createIcons();

        console.log(
          '🎬 MediaDelivery embed player initialization complete!'
        );
      }

      // Start the initialization by loading movies first
      loadMoviesAndInitializePlayer();
    });