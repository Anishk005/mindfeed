
import React, { useState, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  StatusBar,
  FlatList,
  Dimensions,
  TouchableOpacity,
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  TextInput,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { WebView } from 'react-native-webview';
import { database } from './services/database';
import type { User } from '@supabase/supabase-js';

const { height, width } = Dimensions.get('window');

type Tab = 'home' | 'saved' | 'interests' | 'account';
type AuthMode = 'login' | 'signup';

type Video = {
  id: string;
  title: string;
  category: string;
  creator: string;
};

const categories = [
  { name: 'Technology', emoji: '💻', description: 'Tech, AI and innovation' },
  { name: 'Business', emoji: '💼', description: 'Startups and entrepreneurship' },
  { name: 'Finance', emoji: '💰', description: 'Money and investing' },
  { name: 'Science', emoji: '🔬', description: 'Discover how things work' },
  { name: 'Psychology', emoji: '🧠', description: 'Understand the human mind' },
  { name: 'Productivity', emoji: '⚡', description: 'Work smarter every day' },
  { name: 'History', emoji: '🏛️', description: 'Events that shaped our world' },
  { name: 'Health', emoji: '🌱', description: 'Health and wellbeing' },
  { name: 'Design', emoji: '🎨', description: 'Creativity and design' },
  { name: 'Communication', emoji: '🗣️', description: 'Speaking and people skills' },
  { name: 'Education', emoji: '📚', description: 'Learning new skills' },
  { name: 'Geography', emoji: '🌍', description: 'Places and cultures' },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<Tab>('home');
  const [activeIndex, setActiveIndex] = useState(0);

  const [videos, setVideos] = useState<Video[]>([]);
  const [savedVideos, setSavedVideos] = useState<string[]>([]);
  const [likedVideos, setLikedVideos] = useState<string[]>([]);
  const [selectedInterests, setSelectedInterests] = useState<string[]>([]);

  const [isPlayerPageLoading, setIsPlayerPageLoading] = useState(true);
  const [isFeedLoading, setIsFeedLoading] = useState(true);
  const [feedError, setFeedError] = useState<string | null>(null);

  // Authentication states
  const [user, setUser] = useState<User | null>(null);
  const [authMode, setAuthMode] = useState<AuthMode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authMessage, setAuthMessage] = useState<string | null>(null);
  const [checkingSession, setCheckingSession] = useState(true);

  // Check existing login session and listen for authentication changes.
  useEffect(() => {
    let isMounted = true;

    const checkSession = async () => {
      const { data, error } = await database.auth.getSession();

      if (!isMounted) return;

      if (error) {
        console.error('Session check error:', error.message);
      }

      setUser(data.session?.user ?? null);
      setCheckingSession(false);
    };

    checkSession();

    const {
      data: { subscription },
    } = database.auth.onAuthStateChange((_event, session) => {
      if (isMounted) {
        setUser(session?.user ?? null);
        setCheckingSession(false);
      }
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, []);

  // Load published videos and listen for Supabase Realtime updates.
  useEffect(() => {
    let isMounted = true;

    const loadPublishedVideos = async (showLoading = false) => {
      if (showLoading) {
        setIsFeedLoading(true);
      }

      setFeedError(null);

      const { data, error } = await database
        .from('videos')
        .select('video_id, title, category, creator')
        .eq('status', 'published')
        .order('created_at', { ascending: false });

      if (!isMounted) return;

      if (error) {
        console.error('Feed refresh error:', error.message);
        setFeedError(error.message);
      } else {
        const publishedVideos: Video[] = (data ?? []).map((video) => ({
          id: video.video_id,
          title: video.title,
          category: video.category,
          creator: video.creator,
        }));

        setVideos(publishedVideos);
        setFeedError(null);

        setActiveIndex((previousIndex) =>
          Math.min(previousIndex, Math.max(publishedVideos.length - 1, 0))
        );
      }

      if (showLoading && isMounted) {
        setIsFeedLoading(false);
      }
    };

    loadPublishedVideos(true);

    const channel = database
      .channel('mindfeed-video-updates')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'videos',
        },
        () => {
          console.log('Database updated. Refreshing MindFeed...');
          loadPublishedVideos(false);
        }
      )
      .subscribe((status) => {
        console.log('MindFeed Realtime status:', status);
      });

    return () => {
      isMounted = false;
      database.removeChannel(channel);
    };
  }, []);

  useEffect(() => {
    if (activeTab === 'home') {
      setIsPlayerPageLoading(true);
    }
  }, [activeIndex, activeTab]);

  // Login with email and password.
  const handleLogin = async () => {
    const cleanEmail = email.trim().toLowerCase();

    if (!cleanEmail || !password) {
      setAuthError('Please enter your email and password.');
      setAuthMessage(null);
      return;
    }

    setAuthLoading(true);
    setAuthError(null);
    setAuthMessage(null);

    const { error } = await database.auth.signInWithPassword({
      email: cleanEmail,
      password,
    });

    if (error) {
      setAuthError(error.message);
    } else {
      setAuthMessage('Login successful!');
      setPassword('');
    }

    setAuthLoading(false);
  };

  // Create a new account.
  const handleSignup = async () => {
    const cleanEmail = email.trim().toLowerCase();

    if (!cleanEmail || !password) {
      setAuthError('Please enter your email and password.');
      setAuthMessage(null);
      return;
    }

    if (password.length < 6) {
      setAuthError('Your password must contain at least 6 characters.');
      setAuthMessage(null);
      return;
    }

    setAuthLoading(true);
    setAuthError(null);
    setAuthMessage(null);

    const { data, error } = await database.auth.signUp({
      email: cleanEmail,
      password,
    });

    if (error) {
      setAuthError(error.message);
    } else if (data.session) {
      setAuthMessage('Your account has been created successfully!');
      setPassword('');
    } else {
      setAuthMessage(
        'Account created! Please check your email and confirm your account before logging in.'
      );
      setAuthMode('login');
      setPassword('');
    }

    setAuthLoading(false);
  };

  // Logout.
  const handleLogout = async () => {
    setAuthLoading(true);
    setAuthError(null);
    setAuthMessage(null);

    const { error } = await database.auth.signOut();

    if (error) {
      setAuthError(error.message);
    } else {
      setEmail('');
      setPassword('');
      setAuthMessage('You have logged out successfully.');
    }

    setAuthLoading(false);
  };

  const toggleSave = useCallback((id: string) => {
    setSavedVideos((previous) =>
      previous.includes(id)
        ? previous.filter((item) => item !== id)
        : [...previous, id]
    );
  }, []);

  const toggleLike = useCallback((id: string) => {
    setLikedVideos((previous) =>
      previous.includes(id)
        ? previous.filter((item) => item !== id)
        : [...previous, id]
    );
  }, []);

  const toggleInterest = (name: string) => {
    setSelectedInterests((previous) =>
      previous.includes(name)
        ? previous.filter((item) => item !== name)
        : [...previous, name]
    );
  };

  const renderVideo = ({ item, index }: { item: Video; index: number }) => {
    const isActive = index === activeIndex;
    const thumbnailUrl = `https://img.youtube.com/vi/${item.id}/hqdefault.jpg`;

    return (
      <View style={styles.videoPage}>
        {isActive ? (
          <>
            <WebView
              key={item.id}
              source={{
                uri: `https://mindfeed-chi.vercel.app/watch.html?id=${item.id}`,
              }}
              style={styles.webview}
              javaScriptEnabled
              domStorageEnabled
              allowsInlineMediaPlayback
              mediaPlaybackRequiresUserAction
              allowsFullscreenVideo
              originWhitelist={['*']}
              cacheEnabled
              cacheMode="LOAD_DEFAULT"
              onLoadStart={() => setIsPlayerPageLoading(true)}
              onLoadEnd={() => setIsPlayerPageLoading(false)}
              onError={() => setIsPlayerPageLoading(false)}
            />

            {isPlayerPageLoading && (
              <View style={styles.loadingScreen} pointerEvents="none">
                <Image
                  source={{ uri: thumbnailUrl }}
                  style={styles.thumbnail}
                  resizeMode="cover"
                />
                <View style={styles.thumbnailOverlay} />
                <ActivityIndicator size="large" color="#FFFFFF" />
                <Text style={styles.loadingMessage}>
                  Loading your next discovery...
                </Text>
              </View>
            )}
          </>
        ) : (
          <View style={styles.inactiveVideo}>
            <Image
              source={{ uri: thumbnailUrl }}
              style={styles.thumbnail}
              resizeMode="cover"
            />
          </View>
        )}

        <View style={styles.topBar}>
          <Text style={styles.logo}>MindFeed.</Text>
          <Text style={styles.feedLabel}>FOR YOU</Text>
        </View>

        <View style={styles.videoInfo}>
          <Text style={styles.creator}>@{item.creator}</Text>
          <Text style={styles.videoTitle}>{item.title}</Text>
          <Text style={styles.category}>#{item.category}</Text>
        </View>

        <View style={styles.actions}>
          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => toggleLike(item.id)}
          >
            <Text style={styles.actionText}>
              {likedVideos.includes(item.id) ? '❤️' : '🤍'}
            </Text>
            <Text style={styles.actionLabel}>Like</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => toggleSave(item.id)}
          >
            <Text style={styles.actionText}>
              {savedVideos.includes(item.id) ? '🔖' : '📑'}
            </Text>
            <Text style={styles.actionLabel}>Save</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  const renderInterests = () => (
    <ScrollView
      style={styles.page}
      contentContainerStyle={styles.interestsContent}
      showsVerticalScrollIndicator={false}
    >
      <Text style={styles.pageEyebrow}>MAKE IT YOURS</Text>
      <Text style={styles.pageTitle}>What interests you?</Text>
      <Text style={styles.pageDescription}>
        Choose the topics you enjoy. We'll use these to shape your learning feed.
      </Text>

      <View style={styles.selectionInfo}>
        <Text style={styles.selectionCount}>
          {selectedInterests.length} selected
        </Text>
        <Text style={styles.selectionHint}>Choose as many as you like</Text>
      </View>

      <View style={styles.categoryGrid}>
        {categories.map((category) => {
          const selected = selectedInterests.includes(category.name);

          return (
            <Pressable
              key={category.name}
              onPress={() => toggleInterest(category.name)}
              style={[
                styles.categoryCard,
                selected && styles.categoryCardSelected,
              ]}
            >
              <View style={styles.categoryTop}>
                <Text style={styles.categoryEmoji}>{category.emoji}</Text>
                <View
                  style={[
                    styles.selectionCircle,
                    selected && styles.selectionCircleSelected,
                  ]}
                >
                  {selected && <Text style={styles.checkmark}>✓</Text>}
                </View>
              </View>

              <Text style={styles.categoryName}>{category.name}</Text>
              <Text style={styles.categoryDescription}>
                {category.description}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <TouchableOpacity
        style={[
          styles.doneButton,
          selectedInterests.length === 0 && styles.doneButtonDisabled,
        ]}
        disabled={selectedInterests.length === 0}
        onPress={() => setActiveTab('home')}
      >
        <Text style={styles.doneButtonText}>
          Done · {selectedInterests.length} topics
        </Text>
      </TouchableOpacity>
    </ScrollView>
  );

  const renderSaved = () => {
    const savedItems = videos.filter((video) =>
      savedVideos.includes(video.id)
    );

    return (
      <ScrollView
        style={styles.page}
        contentContainerStyle={styles.savedContent}
      >
        <Text style={styles.pageEyebrow}>YOUR COLLECTION</Text>
        <Text style={styles.pageTitle}>Saved videos</Text>
        <Text style={styles.pageDescription}>
          Videos you bookmark will appear here.
        </Text>

        {savedItems.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyEmoji}>🔖</Text>
            <Text style={styles.emptyTitle}>Nothing saved yet</Text>
            <Text style={styles.emptyDescription}>
              Explore your feed and tap Save on videos you want to revisit.
            </Text>
            <TouchableOpacity
              style={styles.doneButton}
              onPress={() => setActiveTab('home')}
            >
              <Text style={styles.doneButtonText}>Explore videos</Text>
            </TouchableOpacity>
          </View>
        ) : (
          savedItems.map((video) => (
            <View key={video.id} style={styles.savedCard}>
              <Image
                source={{
                  uri: `https://img.youtube.com/vi/${video.id}/hqdefault.jpg`,
                }}
                style={styles.savedThumbnail}
              />
              <View style={styles.savedDetails}>
                <Text style={styles.savedTitle}>{video.title}</Text>
                <Text style={styles.savedCategory}>#{video.category}</Text>
                <TouchableOpacity onPress={() => toggleSave(video.id)}>
                  <Text style={styles.removeSave}>Remove from saved</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))
        )}
      </ScrollView>
    );
  };

  // Account screen: guest, login, signup or logged-in profile.
  const renderAccount = () => (
    <KeyboardAvoidingView
      style={styles.page}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.accountContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.pageEyebrow}>YOUR MINDFEED</Text>
        <Text style={styles.pageTitle}>Account</Text>
        <Text style={styles.pageDescription}>
          Your space to manage your MindFeed experience.
        </Text>

        {checkingSession ? (
          <View style={styles.authLoading}>
            <ActivityIndicator size="large" color="#A78BFA" />
            <Text style={styles.authLoadingText}>Checking your account...</Text>
          </View>
        ) : user ? (
          <View style={styles.accountCard}>
            <View style={styles.profileCircle}>
              <Text style={styles.profileEmoji}>👤</Text>
            </View>

            <Text style={styles.accountWelcome}>Welcome to MindFeed!</Text>
            <Text style={styles.accountEmail}>{user.email}</Text>

            <View style={styles.accountStatus}>
              <View style={styles.statusDot} />
              <Text style={styles.accountStatusText}>Signed in</Text>
            </View>

            <TouchableOpacity
              style={[styles.authButton, authLoading && styles.buttonDisabled]}
              onPress={handleLogout}
              disabled={authLoading}
            >
              {authLoading ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.authButtonText}>Log out</Text>
              )}
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.authCard}>
            <View style={styles.authTabs}>
              <Pressable
                style={[
                  styles.authTab,
                  authMode === 'login' && styles.authTabActive,
                ]}
                onPress={() => {
                  setAuthMode('login');
                  setAuthError(null);
                  setAuthMessage(null);
                }}
              >
                <Text
                  style={[
                    styles.authTabText,
                    authMode === 'login' && styles.authTabTextActive,
                  ]}
                >
                  Log in
                </Text>
              </Pressable>

              <Pressable
                style={[
                  styles.authTab,
                  authMode === 'signup' && styles.authTabActive,
                ]}
                onPress={() => {
                  setAuthMode('signup');
                  setAuthError(null);
                  setAuthMessage(null);
                }}
              >
                <Text
                  style={[
                    styles.authTabText,
                    authMode === 'signup' && styles.authTabTextActive,
                  ]}
                >
                  Sign up
                </Text>
              </Pressable>
            </View>

            <Text style={styles.authHeading}>
              {authMode === 'login'
                ? 'Welcome back!'
                : 'Create your account'}
            </Text>

            <Text style={styles.authDescription}>
              {authMode === 'login'
                ? 'Log in to your MindFeed account.'
                : 'Join MindFeed and make learning a daily habit.'}
            </Text>

            <Text style={styles.inputLabel}>EMAIL ADDRESS</Text>
            <TextInput
              style={styles.authInput}
              placeholder="Enter your email"
              placeholderTextColor="#71717A"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              editable={!authLoading}
            />

            <Text style={styles.inputLabel}>PASSWORD</Text>
            <TextInput
              style={styles.authInput}
              placeholder="Enter your password"
              placeholderTextColor="#71717A"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              autoCapitalize="none"
              editable={!authLoading}
            />

            {authError && (
              <View style={styles.authErrorBox}>
                <Text style={styles.authErrorText}>{authError}</Text>
              </View>
            )}

            {authMessage && (
              <View style={styles.authMessageBox}>
                <Text style={styles.authMessageText}>{authMessage}</Text>
              </View>
            )}

            <TouchableOpacity
              style={[
                styles.authButton,
                authLoading && styles.buttonDisabled,
              ]}
              onPress={authMode === 'login' ? handleLogin : handleSignup}
              disabled={authLoading}
            >
              {authLoading ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.authButtonText}>
                  {authMode === 'login' ? 'Log in' : 'Create account'}
                </Text>
              )}
            </TouchableOpacity>

            <Text style={styles.authSwitchText}>
              {authMode === 'login'
                ? "Don't have an account? "
                : 'Already have an account? '}
              <Text
                style={styles.authSwitchLink}
                onPress={() => {
                  setAuthMode(authMode === 'login' ? 'signup' : 'login');
                  setAuthError(null);
                  setAuthMessage(null);
                }}
              >
                {authMode === 'login' ? 'Sign up' : 'Log in'}
              </Text>
            </Text>
          </View>
        )}

        <View style={styles.guestNote}>
          <Text style={styles.guestNoteTitle}>Enjoy MindFeed as a guest</Text>
          <Text style={styles.guestNoteDescription}>
            You can continue exploring videos without creating an account.
            An account will help us add features like syncing your saved videos
            across devices.
          </Text>
          <TouchableOpacity onPress={() => setActiveTab('home')}>
            <Text style={styles.guestExplore}>Continue exploring →</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );

  return (
    <View style={styles.container}>
      <StatusBar hidden />

      {activeTab === 'home' && (
        isFeedLoading ? (
          <View style={styles.feedMessage}>
            <ActivityIndicator size="large" color="#A78BFA" />
            <Text style={styles.feedMessageText}>
              Finding your next discovery...
            </Text>
          </View>
        ) : feedError ? (
          <View style={styles.feedMessage}>
            <Text style={styles.feedMessageTitle}>Couldn't load MindFeed</Text>
            <Text style={styles.feedMessageText}>{feedError}</Text>
          </View>
        ) : videos.length === 0 ? (
          <View style={styles.feedMessage}>
            <Text style={styles.feedMessageTitle}>Your feed is getting ready</Text>
            <Text style={styles.feedMessageText}>
              No published videos yet. Check back after the admin publishes a video.
            </Text>
          </View>
        ) : (
          <FlatList
            data={videos}
            renderItem={renderVideo}
            keyExtractor={(item) => item.id}
            pagingEnabled
            showsVerticalScrollIndicator={false}
            snapToInterval={height}
            decelerationRate="fast"
            onMomentumScrollEnd={(event) => {
              const index = Math.round(
                event.nativeEvent.contentOffset.y / height
              );
              setActiveIndex(index);
            }}
            getItemLayout={(_, index) => ({
              length: height,
              offset: height * index,
              index,
            })}
            initialNumToRender={2}
            maxToRenderPerBatch={2}
            windowSize={3}
          />
        )
      )}

      {activeTab === 'interests' && renderInterests()}
      {activeTab === 'saved' && renderSaved()}
      {activeTab === 'account' && renderAccount()}

      <View style={styles.bottomBar}>
        <Pressable
          style={styles.navItem}
          onPress={() => setActiveTab('home')}
        >
          <Text style={[styles.navIcon, activeTab === 'home' && styles.navSelected]}>
            ⌂
          </Text>
          <Text style={[styles.navLabel, activeTab === 'home' && styles.navSelected]}>
            Home
          </Text>
        </Pressable>

        <Pressable
          style={styles.navItem}
          onPress={() => setActiveTab('saved')}
        >
          <Text style={[styles.navIcon, activeTab === 'saved' && styles.navSelected]}>
            ♧
          </Text>
          <Text style={[styles.navLabel, activeTab === 'saved' && styles.navSelected]}>
            Saved
          </Text>
        </Pressable>

        <Pressable
          style={styles.navItem}
          onPress={() => setActiveTab('interests')}
        >
          <Text style={[styles.navIcon, activeTab === 'interests' && styles.navSelected]}>
            ◈
          </Text>
          <Text style={[styles.navLabel, activeTab === 'interests' && styles.navSelected]}>
            Interests
          </Text>
        </Pressable>

        <Pressable
          style={styles.navItem}
          onPress={() => setActiveTab('account')}
        >
          <Text style={[styles.navIcon, activeTab === 'account' && styles.navSelected]}>
            ◉
          </Text>
          <Text style={[styles.navLabel, activeTab === 'account' && styles.navSelected]}>
            Account
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  feedMessage: {
    flex: 1,
    backgroundColor: '#080808',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
  },
  feedMessageTitle: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 10,
  },
  feedMessageText: {
    color: '#A1A1AA',
    fontSize: 14,
    lineHeight: 21,
    textAlign: 'center',
  },
  container: {
    flex: 1,
    backgroundColor: '#080808',
  },
  videoPage: {
    width,
    height,
    backgroundColor: '#000000',
    overflow: 'hidden',
  },
  webview: {
    ...StyleSheet.absoluteFill,
    backgroundColor: '#000000',
  },
  loadingScreen: {
    ...StyleSheet.absoluteFill,
    backgroundColor: '#000000',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 2,
  },
  thumbnail: {
    ...StyleSheet.absoluteFill,
    width: '100%',
    height: '100%',
  },
  thumbnailOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(0,0,0,0.28)',
  },
  inactiveVideo: {
    ...StyleSheet.absoluteFill,
    backgroundColor: '#000000',
  },
  loadingMessage: {
    color: '#FFFFFF',
    fontSize: 13,
    marginTop: 15,
    fontWeight: '600',
  },
  topBar: {
    position: 'absolute',
    top: 55,
    left: 20,
    right: 20,
    zIndex: 3,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  logo: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: 'bold',
    textShadowColor: '#000000',
    textShadowRadius: 8,
  },
  feedLabel: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: 'bold',
    textShadowColor: '#000000',
    textShadowRadius: 8,
  },
  videoInfo: {
    position: 'absolute',
    bottom: 105,
    left: 20,
    right: 85,
    zIndex: 3,
  },
  creator: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: 'bold',
    marginBottom: 8,
    textShadowColor: '#000000',
    textShadowRadius: 8,
  },
  videoTitle: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '600',
    marginBottom: 7,
    textShadowColor: '#000000',
    textShadowRadius: 8,
  },
  category: {
    color: '#D4D4D8',
    fontSize: 13,
    textShadowColor: '#000000',
    textShadowRadius: 8,
  },
  actions: {
    position: 'absolute',
    right: 17,
    bottom: 155,
    zIndex: 3,
    alignItems: 'center',
    gap: 28,
  },
  actionButton: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionText: {
    fontSize: 31,
    textShadowColor: '#000000',
    textShadowRadius: 8,
  },
  actionLabel: {
    color: '#FFFFFF',
    fontSize: 12,
    marginTop: 5,
    fontWeight: '600',
    textShadowColor: '#000000',
    textShadowRadius: 8,
  },
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 68,
    backgroundColor: '#111111',
    borderTopWidth: 1,
    borderTopColor: '#252525',
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    paddingBottom: 7,
    zIndex: 5,
  },
  navItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navIcon: {
    color: '#888888',
    fontSize: 22,
  },
  navLabel: {
    color: '#888888',
    fontSize: 11,
    marginTop: 3,
  },
  navSelected: {
    color: '#A78BFA',
    fontWeight: 'bold',
  },
  page: {
    flex: 1,
    backgroundColor: '#080808',
  },
  interestsContent: {
    paddingHorizontal: 18,
    paddingTop: 65,
    paddingBottom: 110,
  },
  savedContent: {
    paddingHorizontal: 18,
    paddingTop: 65,
    paddingBottom: 110,
  },
  pageEyebrow: {
    color: '#A78BFA',
    fontSize: 11,
    fontWeight: 'bold',
    letterSpacing: 2,
    marginBottom: 12,
  },
  pageTitle: {
    color: '#FFFFFF',
    fontSize: 29,
    fontWeight: 'bold',
  },
  pageDescription: {
    color: '#A1A1AA',
    fontSize: 14,
    lineHeight: 21,
    marginTop: 10,
    marginBottom: 24,
  },
  selectionInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },
  selectionCount: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: 'bold',
  },
  selectionHint: {
    color: '#888888',
    fontSize: 11,
  },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 12,
  },
  categoryCard: {
    width: '48%',
    minHeight: 132,
    padding: 14,
    borderRadius: 17,
    backgroundColor: '#171717',
    borderWidth: 1,
    borderColor: '#292929',
    justifyContent: 'space-between',
  },
  categoryCardSelected: {
    backgroundColor: '#24163D',
    borderColor: '#8B5CF6',
  },
  categoryTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  categoryEmoji: {
    fontSize: 25,
  },
  selectionCircle: {
    width: 21,
    height: 21,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: '#777777',
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectionCircleSelected: {
    backgroundColor: '#8B5CF6',
    borderColor: '#8B5CF6',
  },
  checkmark: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: 'bold',
  },
  categoryName: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: 'bold',
  },
  categoryDescription: {
    color: '#A1A1AA',
    fontSize: 10,
    marginTop: 5,
  },
  doneButton: {
    backgroundColor: '#7C3AED',
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 25,
  },
  doneButtonDisabled: {
    backgroundColor: '#393044',
  },
  doneButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: 'bold',
  },
  emptyState: {
    alignItems: 'center',
    marginTop: 90,
    paddingHorizontal: 20,
  },
  emptyEmoji: {
    fontSize: 42,
    marginBottom: 15,
  },
  emptyTitle: {
    color: '#FFFFFF',
    fontSize: 19,
    fontWeight: 'bold',
  },
  emptyDescription: {
    color: '#999999',
    fontSize: 13,
    lineHeight: 20,
    textAlign: 'center',
    marginTop: 9,
  },
  savedCard: {
    flexDirection: 'row',
    backgroundColor: '#171717',
    borderRadius: 14,
    padding: 10,
    marginBottom: 13,
  },
  savedThumbnail: {
    width: 110,
    height: 85,
    borderRadius: 9,
  },
  savedDetails: {
    flex: 1,
    paddingLeft: 12,
    justifyContent: 'center',
  },
  savedTitle: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: 'bold',
  },
  savedCategory: {
    color: '#A78BFA',
    fontSize: 11,
    marginTop: 5,
  },
  removeSave: {
    color: '#F87171',
    fontSize: 11,
    marginTop: 8,
  },

  // Account and authentication styles
  accountContent: {
    paddingHorizontal: 20,
    paddingTop: 65,
    paddingBottom: 115,
  },
  authCard: {
    backgroundColor: '#171717',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#292929',
    padding: 20,
    marginTop: 5,
  },
  authTabs: {
    flexDirection: 'row',
    backgroundColor: '#0D0D0D',
    borderRadius: 12,
    padding: 4,
    marginBottom: 25,
  },
  authTab: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 12,
    borderRadius: 9,
  },
  authTabActive: {
    backgroundColor: '#7C3AED',
  },
  authTabText: {
    color: '#A1A1AA',
    fontSize: 13,
    fontWeight: '600',
  },
  authTabTextActive: {
    color: '#FFFFFF',
  },
  authHeading: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: 'bold',
  },
  authDescription: {
    color: '#A1A1AA',
    fontSize: 13,
    lineHeight: 20,
    marginTop: 7,
    marginBottom: 24,
  },
  inputLabel: {
    color: '#D4D4D8',
    fontSize: 10,
    fontWeight: 'bold',
    letterSpacing: 1.2,
    marginBottom: 8,
    marginTop: 12,
  },
  authInput: {
    backgroundColor: '#0D0D0D',
    borderWidth: 1,
    borderColor: '#333333',
    borderRadius: 12,
    color: '#FFFFFF',
    paddingHorizontal: 14,
    paddingVertical: 14,
    fontSize: 14,
  },
  authButton: {
    backgroundColor: '#7C3AED',
    borderRadius: 13,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 50,
    marginTop: 22,
  },
  buttonDisabled: {
    opacity: 0.65,
  },
  authButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: 'bold',
  },
  authErrorBox: {
    backgroundColor: '#3A1717',
    borderRadius: 9,
    padding: 11,
    marginTop: 15,
  },
  authErrorText: {
    color: '#FCA5A5',
    fontSize: 12,
    lineHeight: 18,
  },
  authMessageBox: {
    backgroundColor: '#173322',
    borderRadius: 9,
    padding: 11,
    marginTop: 15,
  },
  authMessageText: {
    color: '#86EFAC',
    fontSize: 12,
    lineHeight: 18,
  },
  authSwitchText: {
    color: '#A1A1AA',
    textAlign: 'center',
    fontSize: 12,
    marginTop: 22,
  },
  authSwitchLink: {
    color: '#C4B5FD',
    fontWeight: 'bold',
  },
  accountCard: {
    backgroundColor: '#171717',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#292929',
    padding: 24,
    alignItems: 'center',
    marginTop: 5,
  },
  profileCircle: {
    width: 75,
    height: 75,
    borderRadius: 38,
    backgroundColor: '#2B1B45',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
  },
  profileEmoji: {
    fontSize: 34,
  },
  accountWelcome: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  accountEmail: {
    color: '#A1A1AA',
    fontSize: 13,
    marginTop: 9,
    textAlign: 'center',
  },
  accountStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 17,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#4ADE80',
    marginRight: 7,
  },
  accountStatusText: {
    color: '#4ADE80',
    fontSize: 12,
    fontWeight: '600',
  },
  authLoading: {
    alignItems: 'center',
    paddingVertical: 45,
  },
  authLoadingText: {
    color: '#A1A1AA',
    fontSize: 13,
    marginTop: 12,
  },
  guestNote: {
    backgroundColor: '#171717',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#292929',
    padding: 18,
    marginTop: 20,
  },
  guestNoteTitle: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: 'bold',
  },
  guestNoteDescription: {
    color: '#A1A1AA',
    fontSize: 12,
    lineHeight: 19,
    marginTop: 8,
  },
  guestExplore: {
    color: '#C4B5FD',
    fontSize: 13,
    fontWeight: 'bold',
    marginTop: 15,
  },
});
