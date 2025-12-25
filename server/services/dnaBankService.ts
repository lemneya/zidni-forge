/**
 * DNA Bank Service - Manages the Perfect 10 DNA templates
 * Provides curated, battle-tested code foundations for rapid app development
 */

import { eq, and, desc, sql } from "drizzle-orm";
import { getDb } from "../db";
import { 
  dnaBankTemplates, 
  projectDna, 
  dnaInstallHistory,
  type DnaBankTemplate,
  type InsertDnaBankTemplate 
} from "../../drizzle/schema";

// The Perfect 10 DNA Templates
export const PERFECT_10_DNA: InsertDnaBankTemplate[] = [
  {
    name: "Firebase Auth + Identity + Profile",
    slug: "firebase-auth",
    description: "Complete authentication system with Firebase Auth, user profiles, and identity management",
    longDescription: `The backbone of any app - handles "who owns what". Includes:
- Firebase Auth integration (email, Google, Apple sign-in)
- User profile management with avatar upload
- Session persistence and token refresh
- Role-based access control foundation
- Secure logout and account deletion`,
    category: "identity",
    framework: "flutter",
    isPerfect10: true,
    rank: 1,
    icon: "🔐",
    color: "#FF9800",
    sourceRepo: "firebase/flutterfire",
    dependencies: JSON.stringify([
      "firebase_core",
      "firebase_auth",
      "cloud_firestore",
      "google_sign_in"
    ]),
    files: JSON.stringify([
      {
        path: "lib/services/auth_service.dart",
        content: `import 'package:firebase_auth/firebase_auth.dart';
import 'package:google_sign_in/google_sign_in.dart';

class AuthService {
  final FirebaseAuth _auth = FirebaseAuth.instance;
  final GoogleSignIn _googleSignIn = GoogleSignIn();

  // Stream of auth state changes
  Stream<User?> get authStateChanges => _auth.authStateChanges();
  
  // Current user
  User? get currentUser => _auth.currentUser;

  // Email/Password Sign In
  Future<UserCredential> signInWithEmail(String email, String password) async {
    return await _auth.signInWithEmailAndPassword(
      email: email,
      password: password,
    );
  }

  // Email/Password Sign Up
  Future<UserCredential> signUpWithEmail(String email, String password) async {
    return await _auth.createUserWithEmailAndPassword(
      email: email,
      password: password,
    );
  }

  // Google Sign In
  Future<UserCredential?> signInWithGoogle() async {
    final GoogleSignInAccount? googleUser = await _googleSignIn.signIn();
    if (googleUser == null) return null;

    final GoogleSignInAuthentication googleAuth = await googleUser.authentication;
    final credential = GoogleAuthProvider.credential(
      accessToken: googleAuth.accessToken,
      idToken: googleAuth.idToken,
    );

    return await _auth.signInWithCredential(credential);
  }

  // Sign Out
  Future<void> signOut() async {
    await _googleSignIn.signOut();
    await _auth.signOut();
  }

  // Password Reset
  Future<void> resetPassword(String email) async {
    await _auth.sendPasswordResetEmail(email: email);
  }
}`,
        language: "dart"
      },
      {
        path: "lib/models/user_profile.dart",
        content: `import 'package:cloud_firestore/cloud_firestore.dart';

class UserProfile {
  final String uid;
  final String email;
  final String? displayName;
  final String? photoUrl;
  final String role;
  final DateTime createdAt;
  final DateTime lastSignedIn;

  UserProfile({
    required this.uid,
    required this.email,
    this.displayName,
    this.photoUrl,
    this.role = 'user',
    required this.createdAt,
    required this.lastSignedIn,
  });

  factory UserProfile.fromFirestore(DocumentSnapshot doc) {
    final data = doc.data() as Map<String, dynamic>;
    return UserProfile(
      uid: doc.id,
      email: data['email'] ?? '',
      displayName: data['displayName'],
      photoUrl: data['photoUrl'],
      role: data['role'] ?? 'user',
      createdAt: (data['createdAt'] as Timestamp).toDate(),
      lastSignedIn: (data['lastSignedIn'] as Timestamp).toDate(),
    );
  }

  Map<String, dynamic> toFirestore() {
    return {
      'email': email,
      'displayName': displayName,
      'photoUrl': photoUrl,
      'role': role,
      'createdAt': Timestamp.fromDate(createdAt),
      'lastSignedIn': Timestamp.fromDate(lastSignedIn),
    };
  }
}`,
        language: "dart"
      },
      {
        path: "lib/providers/auth_provider.dart",
        content: `import 'package:flutter/foundation.dart';
import 'package:firebase_auth/firebase_auth.dart';
import '../services/auth_service.dart';

class AuthProvider extends ChangeNotifier {
  final AuthService _authService = AuthService();
  
  User? _user;
  bool _isLoading = false;
  String? _error;

  User? get user => _user;
  bool get isLoading => _isLoading;
  bool get isAuthenticated => _user != null;
  String? get error => _error;

  AuthProvider() {
    _authService.authStateChanges.listen((user) {
      _user = user;
      notifyListeners();
    });
  }

  Future<bool> signIn(String email, String password) async {
    _isLoading = true;
    _error = null;
    notifyListeners();

    try {
      await _authService.signInWithEmail(email, password);
      _isLoading = false;
      notifyListeners();
      return true;
    } on FirebaseAuthException catch (e) {
      _error = e.message;
      _isLoading = false;
      notifyListeners();
      return false;
    }
  }

  Future<bool> signInWithGoogle() async {
    _isLoading = true;
    _error = null;
    notifyListeners();

    try {
      final result = await _authService.signInWithGoogle();
      _isLoading = false;
      notifyListeners();
      return result != null;
    } catch (e) {
      _error = e.toString();
      _isLoading = false;
      notifyListeners();
      return false;
    }
  }

  Future<void> signOut() async {
    await _authService.signOut();
  }
}`,
        language: "dart"
      }
    ]),
    variables: JSON.stringify([
      { name: "appName", description: "Your app name", default: "MyApp" },
      { name: "enableGoogleSignIn", description: "Enable Google Sign-In", default: true },
      { name: "enableAppleSignIn", description: "Enable Apple Sign-In", default: false }
    ]),
    compatibleWith: JSON.stringify([2, 3, 4, 5, 6, 7, 8]),
    installCount: 0,
    rating: 100,
    isActive: true
  },
  {
    name: "Arabic RTL + Localization",
    slug: "arabic-rtl-i18n",
    description: "Native RTL support with Arabic/English localization - Zidni's foundational DNA",
    longDescription: `Once the RTL shell is locked, every new module inherits it. Includes:
- Complete RTL layout support
- Arabic/English language switching
- Locale-aware formatting (dates, numbers, currency)
- Bidirectional text handling
- RTL-aware navigation and animations
- Future-ready for Chinese localization`,
    category: "foundation",
    framework: "flutter",
    isPerfect10: true,
    rank: 2,
    icon: "🌍",
    color: "#4CAF50",
    sourceRepo: "flutter/flutter",
    dependencies: JSON.stringify([
      "flutter_localizations",
      "intl",
      "shared_preferences"
    ]),
    files: JSON.stringify([
      {
        path: "lib/l10n/app_localizations.dart",
        content: `import 'package:flutter/material.dart';
import 'package:intl/intl.dart';

class AppLocalizations {
  final Locale locale;

  AppLocalizations(this.locale);

  static AppLocalizations of(BuildContext context) {
    return Localizations.of<AppLocalizations>(context, AppLocalizations)!;
  }

  static const LocalizationsDelegate<AppLocalizations> delegate =
      _AppLocalizationsDelegate();

  static const List<Locale> supportedLocales = [
    Locale('en'),
    Locale('ar'),
  ];

  bool get isRTL => locale.languageCode == 'ar';

  // Add your translations here
  static final Map<String, Map<String, String>> _localizedValues = {
    'en': {
      'appTitle': 'My App',
      'welcome': 'Welcome',
      'login': 'Login',
      'logout': 'Logout',
      'settings': 'Settings',
      'language': 'Language',
      'arabic': 'Arabic',
      'english': 'English',
    },
    'ar': {
      'appTitle': 'تطبيقي',
      'welcome': 'مرحباً',
      'login': 'تسجيل الدخول',
      'logout': 'تسجيل الخروج',
      'settings': 'الإعدادات',
      'language': 'اللغة',
      'arabic': 'العربية',
      'english': 'الإنجليزية',
    },
  };

  String translate(String key) {
    return _localizedValues[locale.languageCode]?[key] ?? key;
  }
}

class _AppLocalizationsDelegate
    extends LocalizationsDelegate<AppLocalizations> {
  const _AppLocalizationsDelegate();

  @override
  bool isSupported(Locale locale) {
    return ['en', 'ar'].contains(locale.languageCode);
  }

  @override
  Future<AppLocalizations> load(Locale locale) async {
    return AppLocalizations(locale);
  }

  @override
  bool shouldReload(_AppLocalizationsDelegate old) => false;
}`,
        language: "dart"
      },
      {
        path: "lib/providers/locale_provider.dart",
        content: `import 'package:flutter/material.dart';
import 'package:shared_preferences/shared_preferences.dart';

class LocaleProvider extends ChangeNotifier {
  Locale _locale = const Locale('en');
  
  Locale get locale => _locale;
  bool get isRTL => _locale.languageCode == 'ar';

  LocaleProvider() {
    _loadLocale();
  }

  Future<void> _loadLocale() async {
    final prefs = await SharedPreferences.getInstance();
    final languageCode = prefs.getString('languageCode') ?? 'en';
    _locale = Locale(languageCode);
    notifyListeners();
  }

  Future<void> setLocale(Locale locale) async {
    if (!['en', 'ar'].contains(locale.languageCode)) return;
    
    _locale = locale;
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString('languageCode', locale.languageCode);
    notifyListeners();
  }

  void toggleLocale() {
    setLocale(_locale.languageCode == 'en' 
        ? const Locale('ar') 
        : const Locale('en'));
  }
}`,
        language: "dart"
      },
      {
        path: "lib/widgets/rtl_scaffold.dart",
        content: `import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../providers/locale_provider.dart';

/// A scaffold that automatically handles RTL layout
class RTLScaffold extends StatelessWidget {
  final PreferredSizeWidget? appBar;
  final Widget body;
  final Widget? floatingActionButton;
  final Widget? bottomNavigationBar;
  final Widget? drawer;
  final Widget? endDrawer;

  const RTLScaffold({
    super.key,
    this.appBar,
    required this.body,
    this.floatingActionButton,
    this.bottomNavigationBar,
    this.drawer,
    this.endDrawer,
  });

  @override
  Widget build(BuildContext context) {
    final isRTL = context.watch<LocaleProvider>().isRTL;
    
    return Directionality(
      textDirection: isRTL ? TextDirection.rtl : TextDirection.ltr,
      child: Scaffold(
        appBar: appBar,
        body: body,
        floatingActionButton: floatingActionButton,
        floatingActionButtonLocation: isRTL 
            ? FloatingActionButtonLocation.startFloat
            : FloatingActionButtonLocation.endFloat,
        bottomNavigationBar: bottomNavigationBar,
        drawer: drawer,
        endDrawer: endDrawer,
      ),
    );
  }
}`,
        language: "dart"
      }
    ]),
    variables: JSON.stringify([
      { name: "defaultLocale", description: "Default language", default: "en" },
      { name: "enableChinese", description: "Add Chinese support", default: false }
    ]),
    compatibleWith: JSON.stringify([1, 3, 4, 5, 6, 7, 8]),
    installCount: 0,
    rating: 100,
    isActive: true
  },
  {
    name: "Super-app Shell + GUL Navigation",
    slug: "superapp-shell",
    description: "Bottom navigation with omnipresent overlay - the stable frame for endless modules",
    longDescription: `Your bottom nav + omnipresent GUL overlay is the "frame". If the frame is stable, you can bolt on modules endlessly without touching core. Includes:
- Bottom navigation bar with 4-5 tabs
- Floating action button with GUL overlay
- Nested navigation within tabs
- Deep linking support
- Tab state persistence
- Module-ready architecture`,
    category: "foundation",
    framework: "flutter",
    isPerfect10: true,
    rank: 3,
    icon: "📱",
    color: "#2196F3",
    dependencies: JSON.stringify([
      "go_router",
      "provider"
    ]),
    files: JSON.stringify([
      {
        path: "lib/navigation/app_shell.dart",
        content: `import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

class AppShell extends StatefulWidget {
  final StatefulNavigationShell navigationShell;
  
  const AppShell({
    super.key,
    required this.navigationShell,
  });

  @override
  State<AppShell> createState() => _AppShellState();
}

class _AppShellState extends State<AppShell> {
  bool _isGulOverlayVisible = false;

  void _toggleGulOverlay() {
    setState(() {
      _isGulOverlayVisible = !_isGulOverlayVisible;
    });
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: Stack(
        children: [
          widget.navigationShell,
          if (_isGulOverlayVisible) _buildGulOverlay(),
        ],
      ),
      floatingActionButton: FloatingActionButton(
        onPressed: _toggleGulOverlay,
        child: Icon(_isGulOverlayVisible ? Icons.close : Icons.mic),
      ),
      floatingActionButtonLocation: FloatingActionButtonLocation.centerDocked,
      bottomNavigationBar: BottomAppBar(
        shape: const CircularNotchedRectangle(),
        notchMargin: 8,
        child: Row(
          mainAxisAlignment: MainAxisAlignment.spaceAround,
          children: [
            _buildNavItem(0, Icons.home, 'Home'),
            _buildNavItem(1, Icons.folder, 'Deals'),
            const SizedBox(width: 48), // Space for FAB
            _buildNavItem(2, Icons.analytics, 'Analytics'),
            _buildNavItem(3, Icons.person, 'Profile'),
          ],
        ),
      ),
    );
  }

  Widget _buildNavItem(int index, IconData icon, String label) {
    final isSelected = widget.navigationShell.currentIndex == index;
    return IconButton(
      icon: Icon(
        icon,
        color: isSelected 
            ? Theme.of(context).primaryColor 
            : Colors.grey,
      ),
      onPressed: () => widget.navigationShell.goBranch(index),
      tooltip: label,
    );
  }

  Widget _buildGulOverlay() {
    return Positioned.fill(
      child: GestureDetector(
        onTap: _toggleGulOverlay,
        child: Container(
          color: Colors.black87,
          child: Center(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                const Icon(
                  Icons.mic,
                  size: 80,
                  color: Colors.white,
                ),
                const SizedBox(height: 24),
                const Text(
                  'GUL is listening...',
                  style: TextStyle(
                    color: Colors.white,
                    fontSize: 24,
                    fontWeight: FontWeight.bold,
                  ),
                ),
                const SizedBox(height: 16),
                Text(
                  'Tap anywhere to close',
                  style: TextStyle(
                    color: Colors.white.withOpacity(0.7),
                    fontSize: 14,
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}`,
        language: "dart"
      },
      {
        path: "lib/navigation/app_router.dart",
        content: `import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'app_shell.dart';

final appRouter = GoRouter(
  initialLocation: '/home',
  routes: [
    StatefulShellRoute.indexedStack(
      builder: (context, state, navigationShell) {
        return AppShell(navigationShell: navigationShell);
      },
      branches: [
        StatefulShellBranch(
          routes: [
            GoRoute(
              path: '/home',
              builder: (context, state) => const Placeholder(
                child: Center(child: Text('Home')),
              ),
            ),
          ],
        ),
        StatefulShellBranch(
          routes: [
            GoRoute(
              path: '/deals',
              builder: (context, state) => const Placeholder(
                child: Center(child: Text('Deals')),
              ),
              routes: [
                GoRoute(
                  path: ':dealId',
                  builder: (context, state) {
                    final dealId = state.pathParameters['dealId'];
                    return Placeholder(
                      child: Center(child: Text('Deal: \$dealId')),
                    );
                  },
                ),
              ],
            ),
          ],
        ),
        StatefulShellBranch(
          routes: [
            GoRoute(
              path: '/analytics',
              builder: (context, state) => const Placeholder(
                child: Center(child: Text('Analytics')),
              ),
            ),
          ],
        ),
        StatefulShellBranch(
          routes: [
            GoRoute(
              path: '/profile',
              builder: (context, state) => const Placeholder(
                child: Center(child: Text('Profile')),
              ),
            ),
          ],
        ),
      ],
    ),
  ],
);`,
        language: "dart"
      }
    ]),
    variables: JSON.stringify([
      { name: "tabCount", description: "Number of bottom tabs", default: 4 },
      { name: "enableGulOverlay", description: "Enable GUL voice overlay", default: true }
    ]),
    compatibleWith: JSON.stringify([1, 2, 4, 5, 6, 7, 8]),
    installCount: 0,
    rating: 100,
    isActive: true
  },
  {
    name: "Firestore CRUD + Security Rules",
    slug: "firestore-crud",
    description: "Standard CRUD patterns with security rules - the value is your workflow, not storage tech",
    longDescription: `Deal folders, artifacts, follow-up queue are classic CRUD. Reuse standard rules patterns. Includes:
- Generic CRUD repository pattern
- Firestore security rules templates
- Server timestamps and indexes
- Offline persistence support
- Batch operations
- Real-time listeners with proper cleanup`,
    category: "data",
    framework: "flutter",
    isPerfect10: true,
    rank: 4,
    icon: "🗄️",
    color: "#FF5722",
    sourceRepo: "firebase/quickstart-flutter",
    dependencies: JSON.stringify([
      "cloud_firestore",
      "firebase_core"
    ]),
    files: JSON.stringify([
      {
        path: "lib/repositories/base_repository.dart",
        content: `import 'package:cloud_firestore/cloud_firestore.dart';

abstract class BaseRepository<T> {
  final FirebaseFirestore _firestore = FirebaseFirestore.instance;
  
  String get collectionPath;
  
  CollectionReference<Map<String, dynamic>> get collection =>
      _firestore.collection(collectionPath);

  T fromFirestore(DocumentSnapshot<Map<String, dynamic>> doc);
  Map<String, dynamic> toFirestore(T item);

  // Create
  Future<String> create(T item) async {
    final docRef = await collection.add({
      ...toFirestore(item),
      'createdAt': FieldValue.serverTimestamp(),
      'updatedAt': FieldValue.serverTimestamp(),
    });
    return docRef.id;
  }

  // Read single
  Future<T?> getById(String id) async {
    final doc = await collection.doc(id).get();
    if (!doc.exists) return null;
    return fromFirestore(doc);
  }

  // Read all
  Future<List<T>> getAll() async {
    final snapshot = await collection.get();
    return snapshot.docs.map((doc) => fromFirestore(doc)).toList();
  }

  // Read with query
  Future<List<T>> query({
    required String field,
    required dynamic value,
    String? orderBy,
    bool descending = false,
    int? limit,
  }) async {
    Query<Map<String, dynamic>> query = collection.where(field, isEqualTo: value);
    
    if (orderBy != null) {
      query = query.orderBy(orderBy, descending: descending);
    }
    if (limit != null) {
      query = query.limit(limit);
    }
    
    final snapshot = await query.get();
    return snapshot.docs.map((doc) => fromFirestore(doc)).toList();
  }

  // Update
  Future<void> update(String id, Map<String, dynamic> data) async {
    await collection.doc(id).update({
      ...data,
      'updatedAt': FieldValue.serverTimestamp(),
    });
  }

  // Delete
  Future<void> delete(String id) async {
    await collection.doc(id).delete();
  }

  // Stream single document
  Stream<T?> streamById(String id) {
    return collection.doc(id).snapshots().map((doc) {
      if (!doc.exists) return null;
      return fromFirestore(doc);
    });
  }

  // Stream collection
  Stream<List<T>> streamAll() {
    return collection.snapshots().map((snapshot) {
      return snapshot.docs.map((doc) => fromFirestore(doc)).toList();
    });
  }

  // Batch operations
  Future<void> batchCreate(List<T> items) async {
    final batch = _firestore.batch();
    for (final item in items) {
      final docRef = collection.doc();
      batch.set(docRef, {
        ...toFirestore(item),
        'createdAt': FieldValue.serverTimestamp(),
        'updatedAt': FieldValue.serverTimestamp(),
      });
    }
    await batch.commit();
  }
}`,
        language: "dart"
      },
      {
        path: "firestore.rules",
        content: `rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Helper functions
    function isAuthenticated() {
      return request.auth != null;
    }
    
    function isOwner(userId) {
      return request.auth.uid == userId;
    }
    
    function hasRole(role) {
      return get(/databases/\$(database)/documents/users/\$(request.auth.uid)).data.role == role;
    }
    
    function isAdmin() {
      return hasRole('admin');
    }

    // Users collection
    match /users/{userId} {
      allow read: if isAuthenticated();
      allow create: if isAuthenticated() && isOwner(userId);
      allow update: if isOwner(userId) || isAdmin();
      allow delete: if isAdmin();
    }

    // Deals collection (owner-based)
    match /deals/{dealId} {
      allow read: if isAuthenticated() && 
        (resource.data.ownerUid == request.auth.uid || isAdmin());
      allow create: if isAuthenticated() && 
        request.resource.data.ownerUid == request.auth.uid;
      allow update: if isAuthenticated() && 
        resource.data.ownerUid == request.auth.uid;
      allow delete: if isAuthenticated() && 
        (resource.data.ownerUid == request.auth.uid || isAdmin());
      
      // Nested artifacts
      match /artifacts/{artifactId} {
        allow read, write: if isAuthenticated() && 
          get(/databases/\$(database)/documents/deals/\$(dealId)).data.ownerUid == request.auth.uid;
      }
    }

    // Server-owned collections (read-only for users)
    match /config/{document=**} {
      allow read: if isAuthenticated();
      allow write: if false; // Server-only
    }
  }
}`,
        language: "text"
      }
    ]),
    variables: JSON.stringify([
      { name: "enableOffline", description: "Enable offline persistence", default: true },
      { name: "collections", description: "Collection names", default: ["deals", "artifacts", "followups"] }
    ]),
    compatibleWith: JSON.stringify([1, 2, 3, 5, 6, 7, 8]),
    installCount: 0,
    rating: 100,
    isActive: true
  },
  {
    name: "AI Plumbing Layer",
    slug: "ai-plumbing",
    description: "Voice/STT, OCR hooks, embeddings - expensive to redo, essential infrastructure",
    longDescription: `Not your "secret sauce" by itself—but it's expensive to redo. Zidni's differentiation is governance: GUL voice is allowed; other modules are not. Includes:
- Speech-to-text integration
- Text-to-speech synthesis
- OCR text extraction
- Embedding generation hooks
- AI response streaming
- Rate limiting and error handling`,
    category: "ai",
    framework: "flutter",
    isPerfect10: true,
    rank: 5,
    icon: "🤖",
    color: "#9C27B0",
    dependencies: JSON.stringify([
      "speech_to_text",
      "flutter_tts",
      "google_mlkit_text_recognition",
      "http"
    ]),
    files: JSON.stringify([
      {
        path: "lib/services/voice_service.dart",
        content: `import 'package:speech_to_text/speech_to_text.dart';
import 'package:flutter_tts/flutter_tts.dart';

class VoiceService {
  final SpeechToText _stt = SpeechToText();
  final FlutterTts _tts = FlutterTts();
  
  bool _isListening = false;
  bool _isInitialized = false;

  bool get isListening => _isListening;

  Future<bool> initialize() async {
    if (_isInitialized) return true;
    
    _isInitialized = await _stt.initialize(
      onError: (error) => print('STT Error: \$error'),
      onStatus: (status) => print('STT Status: \$status'),
    );

    await _tts.setLanguage('en-US');
    await _tts.setSpeechRate(0.5);
    await _tts.setVolume(1.0);
    
    return _isInitialized;
  }

  Future<void> startListening({
    required Function(String) onResult,
    String localeId = 'en_US',
  }) async {
    if (!_isInitialized) await initialize();
    if (_isListening) return;

    _isListening = true;
    await _stt.listen(
      onResult: (result) {
        if (result.finalResult) {
          onResult(result.recognizedWords);
        }
      },
      localeId: localeId,
      listenMode: ListenMode.confirmation,
    );
  }

  Future<void> stopListening() async {
    _isListening = false;
    await _stt.stop();
  }

  Future<void> speak(String text, {String language = 'en-US'}) async {
    await _tts.setLanguage(language);
    await _tts.speak(text);
  }

  Future<void> stopSpeaking() async {
    await _tts.stop();
  }

  void dispose() {
    _stt.stop();
    _tts.stop();
  }
}`,
        language: "dart"
      },
      {
        path: "lib/services/ocr_service.dart",
        content: `import 'dart:io';
import 'package:google_mlkit_text_recognition/google_mlkit_text_recognition.dart';

class OcrService {
  final TextRecognizer _textRecognizer = TextRecognizer();

  Future<String> extractText(File imageFile) async {
    final inputImage = InputImage.fromFile(imageFile);
    final recognizedText = await _textRecognizer.processImage(inputImage);
    return recognizedText.text;
  }

  Future<List<TextBlock>> extractTextBlocks(File imageFile) async {
    final inputImage = InputImage.fromFile(imageFile);
    final recognizedText = await _textRecognizer.processImage(inputImage);
    return recognizedText.blocks;
  }

  Future<Map<String, dynamic>> extractStructuredData(File imageFile) async {
    final blocks = await extractTextBlocks(imageFile);
    
    return {
      'fullText': blocks.map((b) => b.text).join('\\n'),
      'blocks': blocks.map((block) => {
        return {
          'text': block.text,
          'boundingBox': {
            'left': block.boundingBox.left,
            'top': block.boundingBox.top,
            'right': block.boundingBox.right,
            'bottom': block.boundingBox.bottom,
          },
          'lines': block.lines.map((line) => line.text).toList(),
        };
      }).toList(),
    };
  }

  void dispose() {
    _textRecognizer.close();
  }
}`,
        language: "dart"
      },
      {
        path: "lib/services/ai_client.dart",
        content: `import 'dart:async';
import 'dart:convert';
import 'package:http/http.dart' as http;

class AIClient {
  final String baseUrl;
  final String apiKey;
  
  AIClient({
    required this.baseUrl,
    required this.apiKey,
  });

  // Standard completion
  Future<String> complete(String prompt, {
    String model = 'gpt-4',
    double temperature = 0.7,
    int maxTokens = 1000,
  }) async {
    final response = await http.post(
      Uri.parse('\$baseUrl/chat/completions'),
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer \$apiKey',
      },
      body: jsonEncode({
        'model': model,
        'messages': [{'role': 'user', 'content': prompt}],
        'temperature': temperature,
        'max_tokens': maxTokens,
      }),
    );

    if (response.statusCode != 200) {
      throw Exception('AI request failed: \${response.body}');
    }

    final data = jsonDecode(response.body);
    return data['choices'][0]['message']['content'];
  }

  // Streaming completion
  Stream<String> streamComplete(String prompt, {
    String model = 'gpt-4',
    double temperature = 0.7,
  }) async* {
    final request = http.Request('POST', Uri.parse('\$baseUrl/chat/completions'));
    request.headers.addAll({
      'Content-Type': 'application/json',
      'Authorization': 'Bearer \$apiKey',
    });
    request.body = jsonEncode({
      'model': model,
      'messages': [{'role': 'user', 'content': prompt}],
      'temperature': temperature,
      'stream': true,
    });

    final response = await http.Client().send(request);
    
    await for (final chunk in response.stream.transform(utf8.decoder)) {
      for (final line in chunk.split('\\n')) {
        if (line.startsWith('data: ') && line != 'data: [DONE]') {
          final data = jsonDecode(line.substring(6));
          final content = data['choices']?[0]?['delta']?['content'];
          if (content != null) {
            yield content;
          }
        }
      }
    }
  }
}`,
        language: "dart"
      }
    ]),
    variables: JSON.stringify([
      { name: "defaultLanguage", description: "Default STT/TTS language", default: "en-US" },
      { name: "enableArabic", description: "Enable Arabic voice support", default: true }
    ]),
    compatibleWith: JSON.stringify([1, 2, 3, 4, 6, 7, 8]),
    installCount: 0,
    rating: 100,
    isActive: true
  },
  {
    name: "Chatbot / Conversational UI",
    slug: "chatbot-ui",
    description: "Full-featured chat interface with streaming, markdown, and AI hooks",
    longDescription: `A well-architected chatbot with streaming, markdown, history, and AI hooks is HARD to rebuild every time. Includes:
- Chat bubble UI with avatars
- Streaming response display
- Markdown rendering with code blocks
- Message history persistence
- Typing indicators
- Quick action suggestions
- Voice input integration
- File/image attachments`,
    category: "ai",
    framework: "flutter",
    isPerfect10: true,
    rank: 6,
    icon: "💬",
    color: "#00BCD4",
    sourceRepo: "flyerhq/flutter_chat_ui",
    dependencies: JSON.stringify([
      "flutter_markdown",
      "provider",
      "uuid"
    ]),
    files: JSON.stringify([
      {
        path: "lib/models/chat_message.dart",
        content: `import 'package:uuid/uuid.dart';

enum MessageRole { user, assistant, system }
enum MessageStatus { sending, sent, error }

class ChatMessage {
  final String id;
  final MessageRole role;
  final String content;
  final DateTime timestamp;
  final MessageStatus status;
  final List<String>? attachments;
  final Map<String, dynamic>? metadata;

  ChatMessage({
    String? id,
    required this.role,
    required this.content,
    DateTime? timestamp,
    this.status = MessageStatus.sent,
    this.attachments,
    this.metadata,
  }) : id = id ?? const Uuid().v4(),
       timestamp = timestamp ?? DateTime.now();

  ChatMessage copyWith({
    String? content,
    MessageStatus? status,
  }) {
    return ChatMessage(
      id: id,
      role: role,
      content: content ?? this.content,
      timestamp: timestamp,
      status: status ?? this.status,
      attachments: attachments,
      metadata: metadata,
    );
  }

  Map<String, dynamic> toJson() => {
    'id': id,
    'role': role.name,
    'content': content,
    'timestamp': timestamp.toIso8601String(),
    'status': status.name,
    'attachments': attachments,
    'metadata': metadata,
  };

  factory ChatMessage.fromJson(Map<String, dynamic> json) => ChatMessage(
    id: json['id'],
    role: MessageRole.values.byName(json['role']),
    content: json['content'],
    timestamp: DateTime.parse(json['timestamp']),
    status: MessageStatus.values.byName(json['status']),
    attachments: json['attachments']?.cast<String>(),
    metadata: json['metadata'],
  );
}`,
        language: "dart"
      },
      {
        path: "lib/widgets/chat_screen.dart",
        content: `import 'package:flutter/material.dart';
import 'package:flutter_markdown/flutter_markdown.dart';
import '../models/chat_message.dart';

class ChatScreen extends StatefulWidget {
  final List<ChatMessage> messages;
  final bool isLoading;
  final String? streamingContent;
  final Function(String) onSendMessage;
  final VoidCallback? onVoiceInput;

  const ChatScreen({
    super.key,
    required this.messages,
    this.isLoading = false,
    this.streamingContent,
    required this.onSendMessage,
    this.onVoiceInput,
  });

  @override
  State<ChatScreen> createState() => _ChatScreenState();
}

class _ChatScreenState extends State<ChatScreen> {
  final TextEditingController _controller = TextEditingController();
  final ScrollController _scrollController = ScrollController();

  void _sendMessage() {
    final text = _controller.text.trim();
    if (text.isEmpty) return;
    
    widget.onSendMessage(text);
    _controller.clear();
    _scrollToBottom();
  }

  void _scrollToBottom() {
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (_scrollController.hasClients) {
        _scrollController.animateTo(
          _scrollController.position.maxScrollExtent,
          duration: const Duration(milliseconds: 300),
          curve: Curves.easeOut,
        );
      }
    });
  }

  @override
  Widget build(BuildContext context) {
    return Column(
      children: [
        Expanded(
          child: ListView.builder(
            controller: _scrollController,
            padding: const EdgeInsets.all(16),
            itemCount: widget.messages.length + (widget.streamingContent != null ? 1 : 0),
            itemBuilder: (context, index) {
              if (index == widget.messages.length && widget.streamingContent != null) {
                return _ChatBubble(
                  message: ChatMessage(
                    role: MessageRole.assistant,
                    content: widget.streamingContent!,
                  ),
                  isStreaming: true,
                );
              }
              return _ChatBubble(message: widget.messages[index]);
            },
          ),
        ),
        if (widget.isLoading && widget.streamingContent == null)
          const Padding(
            padding: EdgeInsets.all(8),
            child: _TypingIndicator(),
          ),
        _buildInputArea(),
      ],
    );
  }

  Widget _buildInputArea() {
    return Container(
      padding: const EdgeInsets.all(8),
      decoration: BoxDecoration(
        color: Theme.of(context).cardColor,
        boxShadow: [
          BoxShadow(
            color: Colors.black.withOpacity(0.1),
            blurRadius: 4,
            offset: const Offset(0, -2),
          ),
        ],
      ),
      child: Row(
        children: [
          if (widget.onVoiceInput != null)
            IconButton(
              icon: const Icon(Icons.mic),
              onPressed: widget.onVoiceInput,
            ),
          Expanded(
            child: TextField(
              controller: _controller,
              decoration: const InputDecoration(
                hintText: 'Type a message...',
                border: OutlineInputBorder(),
                contentPadding: EdgeInsets.symmetric(horizontal: 16, vertical: 8),
              ),
              maxLines: null,
              textInputAction: TextInputAction.send,
              onSubmitted: (_) => _sendMessage(),
            ),
          ),
          const SizedBox(width: 8),
          IconButton(
            icon: const Icon(Icons.send),
            onPressed: _sendMessage,
          ),
        ],
      ),
    );
  }
}

class _ChatBubble extends StatelessWidget {
  final ChatMessage message;
  final bool isStreaming;

  const _ChatBubble({
    required this.message,
    this.isStreaming = false,
  });

  @override
  Widget build(BuildContext context) {
    final isUser = message.role == MessageRole.user;
    
    return Align(
      alignment: isUser ? Alignment.centerRight : Alignment.centerLeft,
      child: Container(
        margin: const EdgeInsets.symmetric(vertical: 4),
        padding: const EdgeInsets.all(12),
        constraints: BoxConstraints(
          maxWidth: MediaQuery.of(context).size.width * 0.75,
        ),
        decoration: BoxDecoration(
          color: isUser 
              ? Theme.of(context).primaryColor 
              : Theme.of(context).cardColor,
          borderRadius: BorderRadius.circular(16),
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            MarkdownBody(
              data: message.content,
              styleSheet: MarkdownStyleSheet(
                p: TextStyle(
                  color: isUser ? Colors.white : null,
                ),
              ),
            ),
            if (isStreaming)
              const _CursorBlink(),
          ],
        ),
      ),
    );
  }
}

class _TypingIndicator extends StatelessWidget {
  const _TypingIndicator();

  @override
  Widget build(BuildContext context) {
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: List.generate(3, (index) {
        return AnimatedContainer(
          duration: Duration(milliseconds: 300 + (index * 100)),
          margin: const EdgeInsets.symmetric(horizontal: 2),
          width: 8,
          height: 8,
          decoration: BoxDecoration(
            color: Theme.of(context).primaryColor.withOpacity(0.5),
            shape: BoxShape.circle,
          ),
        );
      }),
    );
  }
}

class _CursorBlink extends StatefulWidget {
  const _CursorBlink();

  @override
  State<_CursorBlink> createState() => _CursorBlinkState();
}

class _CursorBlinkState extends State<_CursorBlink> 
    with SingleTickerProviderStateMixin {
  late AnimationController _controller;

  @override
  void initState() {
    super.initState();
    _controller = AnimationController(
      duration: const Duration(milliseconds: 500),
      vsync: this,
    )..repeat(reverse: true);
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return FadeTransition(
      opacity: _controller,
      child: Container(
        width: 2,
        height: 16,
        color: Theme.of(context).primaryColor,
      ),
    );
  }
}`,
        language: "dart"
      }
    ]),
    variables: JSON.stringify([
      { name: "enableVoiceInput", description: "Enable voice input button", default: true },
      { name: "enableMarkdown", description: "Render markdown in messages", default: true }
    ]),
    compatibleWith: JSON.stringify([1, 2, 3, 4, 5, 7, 8]),
    installCount: 0,
    rating: 100,
    isActive: true
  },
  {
    name: "Agentic Access Layer",
    slug: "agentic-access",
    description: "Call AI agents with tools, chain actions, connect to MCP servers - the future of apps",
    longDescription: `This lets your app call AI agents, chain actions, and integrate with MCP servers. The future of app development. Includes:
- Agent client with tool calling
- Tool registry for available actions
- MCP server connector
- Action chaining and orchestration
- Agent memory/context management
- Human-in-the-loop approval gates
- Permission system for agent actions`,
    category: "ai",
    framework: "flutter",
    isPerfect10: true,
    rank: 7,
    icon: "🧠",
    color: "#673AB7",
    dependencies: JSON.stringify([
      "http",
      "web_socket_channel"
    ]),
    files: JSON.stringify([
      {
        path: "lib/agents/agent_client.dart",
        content: `import 'dart:async';
import 'dart:convert';
import 'package:http/http.dart' as http;
import 'tool_registry.dart';

class AgentClient {
  final String baseUrl;
  final String apiKey;
  final ToolRegistry toolRegistry;
  final List<Map<String, dynamic>> _conversationHistory = [];

  AgentClient({
    required this.baseUrl,
    required this.apiKey,
    required this.toolRegistry,
  });

  Future<AgentResponse> run(String prompt, {
    bool requireApproval = false,
    int maxIterations = 10,
  }) async {
    _conversationHistory.add({
      'role': 'user',
      'content': prompt,
    });

    for (int i = 0; i < maxIterations; i++) {
      final response = await _callLLM();
      
      if (response.toolCalls.isEmpty) {
        // No more tool calls, return final response
        return AgentResponse(
          content: response.content,
          toolsUsed: response.toolsUsed,
          iterations: i + 1,
        );
      }

      // Execute tool calls
      for (final toolCall in response.toolCalls) {
        if (requireApproval) {
          final approved = await _requestApproval(toolCall);
          if (!approved) {
            return AgentResponse(
              content: 'Action cancelled by user',
              toolsUsed: response.toolsUsed,
              iterations: i + 1,
              cancelled: true,
            );
          }
        }

        final result = await toolRegistry.execute(
          toolCall.name,
          toolCall.arguments,
        );

        _conversationHistory.add({
          'role': 'tool',
          'tool_call_id': toolCall.id,
          'content': jsonEncode(result),
        });
      }
    }

    return AgentResponse(
      content: 'Max iterations reached',
      toolsUsed: [],
      iterations: maxIterations,
    );
  }

  Future<_LLMResponse> _callLLM() async {
    final response = await http.post(
      Uri.parse('\$baseUrl/chat/completions'),
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer \$apiKey',
      },
      body: jsonEncode({
        'model': 'gpt-4',
        'messages': _conversationHistory,
        'tools': toolRegistry.getToolDefinitions(),
        'tool_choice': 'auto',
      }),
    );

    final data = jsonDecode(response.body);
    final message = data['choices'][0]['message'];
    
    _conversationHistory.add(message);

    final toolCalls = (message['tool_calls'] as List?)
        ?.map((tc) => ToolCall(
              id: tc['id'],
              name: tc['function']['name'],
              arguments: jsonDecode(tc['function']['arguments']),
            ))
        .toList() ?? [];

    return _LLMResponse(
      content: message['content'] ?? '',
      toolCalls: toolCalls,
      toolsUsed: toolCalls.map((tc) => tc.name).toList(),
    );
  }

  Future<bool> _requestApproval(ToolCall toolCall) async {
    // Override this method to implement approval UI
    return true;
  }

  void clearHistory() {
    _conversationHistory.clear();
  }
}

class AgentResponse {
  final String content;
  final List<String> toolsUsed;
  final int iterations;
  final bool cancelled;

  AgentResponse({
    required this.content,
    required this.toolsUsed,
    required this.iterations,
    this.cancelled = false,
  });
}

class ToolCall {
  final String id;
  final String name;
  final Map<String, dynamic> arguments;

  ToolCall({
    required this.id,
    required this.name,
    required this.arguments,
  });
}

class _LLMResponse {
  final String content;
  final List<ToolCall> toolCalls;
  final List<String> toolsUsed;

  _LLMResponse({
    required this.content,
    required this.toolCalls,
    required this.toolsUsed,
  });
}`,
        language: "dart"
      },
      {
        path: "lib/agents/tool_registry.dart",
        content: `typedef ToolHandler = Future<Map<String, dynamic>> Function(Map<String, dynamic> args);

class ToolRegistry {
  final Map<String, Tool> _tools = {};

  void register(Tool tool) {
    _tools[tool.name] = tool;
  }

  void unregister(String name) {
    _tools.remove(name);
  }

  List<Map<String, dynamic>> getToolDefinitions() {
    return _tools.values.map((tool) => tool.toDefinition()).toList();
  }

  Future<Map<String, dynamic>> execute(
    String name,
    Map<String, dynamic> arguments,
  ) async {
    final tool = _tools[name];
    if (tool == null) {
      return {'error': 'Tool not found: \$name'};
    }

    // Check permissions
    if (!tool.isAllowed) {
      return {'error': 'Tool not permitted: \$name'};
    }

    try {
      return await tool.handler(arguments);
    } catch (e) {
      return {'error': e.toString()};
    }
  }

  List<String> get availableTools => _tools.keys.toList();
}

class Tool {
  final String name;
  final String description;
  final Map<String, ToolParameter> parameters;
  final ToolHandler handler;
  final bool requiresApproval;
  bool isAllowed;

  Tool({
    required this.name,
    required this.description,
    required this.parameters,
    required this.handler,
    this.requiresApproval = false,
    this.isAllowed = true,
  });

  Map<String, dynamic> toDefinition() {
    return {
      'type': 'function',
      'function': {
        'name': name,
        'description': description,
        'parameters': {
          'type': 'object',
          'properties': parameters.map((key, param) => MapEntry(key, {
            'type': param.type,
            'description': param.description,
            if (param.enumValues != null) 'enum': param.enumValues,
          })),
          'required': parameters.entries
              .where((e) => e.value.required)
              .map((e) => e.key)
              .toList(),
        },
      },
    };
  }
}

class ToolParameter {
  final String type;
  final String description;
  final bool required;
  final List<String>? enumValues;

  ToolParameter({
    required this.type,
    required this.description,
    this.required = false,
    this.enumValues,
  });
}`,
        language: "dart"
      },
      {
        path: "lib/agents/mcp_connector.dart",
        content: `import 'dart:async';
import 'dart:convert';
import 'package:web_socket_channel/web_socket_channel.dart';
import 'tool_registry.dart';

class MCPConnector {
  final String serverUrl;
  final ToolRegistry toolRegistry;
  
  WebSocketChannel? _channel;
  final _responseController = StreamController<Map<String, dynamic>>.broadcast();
  int _messageId = 0;
  final Map<int, Completer<Map<String, dynamic>>> _pendingRequests = {};

  MCPConnector({
    required this.serverUrl,
    required this.toolRegistry,
  });

  Future<void> connect() async {
    _channel = WebSocketChannel.connect(Uri.parse(serverUrl));
    
    _channel!.stream.listen(
      (message) {
        final data = jsonDecode(message);
        _handleMessage(data);
      },
      onError: (error) {
        print('MCP Error: \$error');
      },
      onDone: () {
        print('MCP Connection closed');
      },
    );

    // Initialize connection
    await _sendRequest('initialize', {
      'protocolVersion': '2024-11-05',
      'capabilities': {
        'tools': {},
      },
      'clientInfo': {
        'name': 'ZidniForge',
        'version': '1.0.0',
      },
    });

    // List available tools
    final toolsResponse = await _sendRequest('tools/list', {});
    _registerMCPTools(toolsResponse['tools'] ?? []);
  }

  void _handleMessage(Map<String, dynamic> data) {
    final id = data['id'];
    if (id != null && _pendingRequests.containsKey(id)) {
      _pendingRequests[id]!.complete(data['result'] ?? data);
      _pendingRequests.remove(id);
    } else {
      _responseController.add(data);
    }
  }

  Future<Map<String, dynamic>> _sendRequest(
    String method,
    Map<String, dynamic> params,
  ) async {
    final id = ++_messageId;
    final completer = Completer<Map<String, dynamic>>();
    _pendingRequests[id] = completer;

    _channel!.sink.add(jsonEncode({
      'jsonrpc': '2.0',
      'id': id,
      'method': method,
      'params': params,
    }));

    return completer.future.timeout(
      const Duration(seconds: 30),
      onTimeout: () {
        _pendingRequests.remove(id);
        throw TimeoutException('MCP request timed out');
      },
    );
  }

  void _registerMCPTools(List<dynamic> tools) {
    for (final toolDef in tools) {
      final tool = Tool(
        name: 'mcp_\${toolDef['name']}',
        description: toolDef['description'] ?? '',
        parameters: _parseParameters(toolDef['inputSchema']),
        handler: (args) => _callMCPTool(toolDef['name'], args),
      );
      toolRegistry.register(tool);
    }
  }

  Map<String, ToolParameter> _parseParameters(Map<String, dynamic>? schema) {
    if (schema == null) return {};
    
    final properties = schema['properties'] as Map<String, dynamic>? ?? {};
    final required = (schema['required'] as List?)?.cast<String>() ?? [];

    return properties.map((key, value) => MapEntry(
      key,
      ToolParameter(
        type: value['type'] ?? 'string',
        description: value['description'] ?? '',
        required: required.contains(key),
        enumValues: (value['enum'] as List?)?.cast<String>(),
      ),
    ));
  }

  Future<Map<String, dynamic>> _callMCPTool(
    String name,
    Map<String, dynamic> arguments,
  ) async {
    return await _sendRequest('tools/call', {
      'name': name,
      'arguments': arguments,
    });
  }

  void disconnect() {
    _channel?.sink.close();
    _responseController.close();
  }
}`,
        language: "dart"
      }
    ]),
    variables: JSON.stringify([
      { name: "requireApprovalByDefault", description: "Require human approval for all actions", default: false },
      { name: "maxIterations", description: "Max agent iterations", default: 10 }
    ]),
    compatibleWith: JSON.stringify([1, 2, 3, 4, 5, 6, 8]),
    installCount: 0,
    rating: 100,
    isActive: true
  },
  {
    name: "CodeWithAndrea Architecture",
    slug: "clean-architecture",
    description: "Repository/service layering - keeps Firestore + business logic clean as your app grows",
    longDescription: `This is how you keep Firestore + business logic clean as Zidni grows. Helps you avoid the "spaghetti feature creep" that kills velocity. Includes:
- Repository pattern for data access
- Service layer for business logic
- Clean separation of concerns
- Dependency injection setup
- Error handling patterns
- Testing structure`,
    category: "architecture",
    framework: "flutter",
    isPerfect10: true,
    rank: 8,
    icon: "📐",
    color: "#607D8B",
    sourceRepo: "bizz84/starter_architecture_flutter_firebase",
    dependencies: JSON.stringify([
      "provider",
      "get_it"
    ]),
    files: JSON.stringify([
      {
        path: "lib/core/result.dart",
        content: `/// A Result type for handling success/failure without exceptions
sealed class Result<T> {
  const Result();
  
  factory Result.success(T value) = Success<T>;
  factory Result.failure(AppError error) = Failure<T>;

  R when<R>({
    required R Function(T value) success,
    required R Function(AppError error) failure,
  }) {
    return switch (this) {
      Success(:final value) => success(value),
      Failure(:final error) => failure(error),
    };
  }

  T? get valueOrNull => switch (this) {
    Success(:final value) => value,
    Failure() => null,
  };

  AppError? get errorOrNull => switch (this) {
    Success() => null,
    Failure(:final error) => error,
  };
}

class Success<T> extends Result<T> {
  final T value;
  const Success(this.value);
}

class Failure<T> extends Result<T> {
  final AppError error;
  const Failure(this.error);
}

class AppError {
  final String code;
  final String message;
  final dynamic originalError;

  const AppError({
    required this.code,
    required this.message,
    this.originalError,
  });

  @override
  String toString() => 'AppError(\$code): \$message';
}`,
        language: "dart"
      },
      {
        path: "lib/core/service_locator.dart",
        content: `import 'package:get_it/get_it.dart';

final sl = GetIt.instance;

Future<void> setupServiceLocator() async {
  // Register repositories
  // sl.registerLazySingleton<AuthRepository>(() => AuthRepositoryImpl());
  // sl.registerLazySingleton<DealRepository>(() => DealRepositoryImpl());

  // Register services
  // sl.registerLazySingleton<AuthService>(() => AuthService(sl()));
  // sl.registerLazySingleton<DealService>(() => DealService(sl()));

  // Register providers/controllers
  // sl.registerFactory<AuthProvider>(() => AuthProvider(sl()));
}

/// Helper to get dependencies
T locate<T extends Object>() => sl<T>();`,
        language: "dart"
      },
      {
        path: "lib/features/example/data/example_repository.dart",
        content: `import '../../../core/result.dart';
import '../domain/example_model.dart';

/// Repository interface - defines what data operations are available
abstract class ExampleRepository {
  Future<Result<List<ExampleModel>>> getAll();
  Future<Result<ExampleModel>> getById(String id);
  Future<Result<String>> create(ExampleModel item);
  Future<Result<void>> update(ExampleModel item);
  Future<Result<void>> delete(String id);
  Stream<List<ExampleModel>> watchAll();
}

/// Repository implementation - handles actual data access
class ExampleRepositoryImpl implements ExampleRepository {
  // Inject your data source (Firestore, API, etc.)
  // final FirebaseFirestore _firestore;
  // ExampleRepositoryImpl(this._firestore);

  @override
  Future<Result<List<ExampleModel>>> getAll() async {
    try {
      // final snapshot = await _firestore.collection('examples').get();
      // final items = snapshot.docs.map((doc) => ExampleModel.fromFirestore(doc)).toList();
      // return Result.success(items);
      return Result.success([]);
    } catch (e) {
      return Result.failure(AppError(
        code: 'fetch_failed',
        message: 'Failed to fetch items',
        originalError: e,
      ));
    }
  }

  @override
  Future<Result<ExampleModel>> getById(String id) async {
    try {
      // Implementation
      throw UnimplementedError();
    } catch (e) {
      return Result.failure(AppError(
        code: 'fetch_failed',
        message: 'Failed to fetch item',
        originalError: e,
      ));
    }
  }

  @override
  Future<Result<String>> create(ExampleModel item) async {
    try {
      // Implementation
      throw UnimplementedError();
    } catch (e) {
      return Result.failure(AppError(
        code: 'create_failed',
        message: 'Failed to create item',
        originalError: e,
      ));
    }
  }

  @override
  Future<Result<void>> update(ExampleModel item) async {
    try {
      // Implementation
      throw UnimplementedError();
    } catch (e) {
      return Result.failure(AppError(
        code: 'update_failed',
        message: 'Failed to update item',
        originalError: e,
      ));
    }
  }

  @override
  Future<Result<void>> delete(String id) async {
    try {
      // Implementation
      throw UnimplementedError();
    } catch (e) {
      return Result.failure(AppError(
        code: 'delete_failed',
        message: 'Failed to delete item',
        originalError: e,
      ));
    }
  }

  @override
  Stream<List<ExampleModel>> watchAll() {
    // return _firestore.collection('examples').snapshots().map(...)
    return Stream.value([]);
  }
}`,
        language: "dart"
      },
      {
        path: "lib/features/example/domain/example_model.dart",
        content: `/// Domain model - pure Dart, no framework dependencies
class ExampleModel {
  final String id;
  final String title;
  final String description;
  final DateTime createdAt;
  final DateTime updatedAt;

  const ExampleModel({
    required this.id,
    required this.title,
    required this.description,
    required this.createdAt,
    required this.updatedAt,
  });

  ExampleModel copyWith({
    String? title,
    String? description,
  }) {
    return ExampleModel(
      id: id,
      title: title ?? this.title,
      description: description ?? this.description,
      createdAt: createdAt,
      updatedAt: DateTime.now(),
    );
  }

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is ExampleModel &&
          runtimeType == other.runtimeType &&
          id == other.id;

  @override
  int get hashCode => id.hashCode;
}`,
        language: "dart"
      },
      {
        path: "lib/features/example/application/example_service.dart",
        content: `import '../../../core/result.dart';
import '../data/example_repository.dart';
import '../domain/example_model.dart';

/// Service layer - contains business logic
class ExampleService {
  final ExampleRepository _repository;

  ExampleService(this._repository);

  Future<Result<List<ExampleModel>>> getAllItems() async {
    return _repository.getAll();
  }

  Future<Result<ExampleModel>> getItem(String id) async {
    return _repository.getById(id);
  }

  Future<Result<String>> createItem({
    required String title,
    required String description,
  }) async {
    // Business validation
    if (title.isEmpty) {
      return Result.failure(const AppError(
        code: 'validation_error',
        message: 'Title cannot be empty',
      ));
    }

    final item = ExampleModel(
      id: '', // Will be set by repository
      title: title,
      description: description,
      createdAt: DateTime.now(),
      updatedAt: DateTime.now(),
    );

    return _repository.create(item);
  }

  Future<Result<void>> updateItem(ExampleModel item) async {
    // Business validation
    if (item.title.isEmpty) {
      return Result.failure(const AppError(
        code: 'validation_error',
        message: 'Title cannot be empty',
      ));
    }

    return _repository.update(item);
  }

  Future<Result<void>> deleteItem(String id) async {
    return _repository.delete(id);
  }

  Stream<List<ExampleModel>> watchAllItems() {
    return _repository.watchAll();
  }
}`,
        language: "dart"
      }
    ]),
    variables: JSON.stringify([
      { name: "useGetIt", description: "Use GetIt for dependency injection", default: true },
      { name: "useRiverpod", description: "Use Riverpod instead of Provider", default: false }
    ]),
    compatibleWith: JSON.stringify([1, 2, 3, 4, 5, 6, 7]),
    installCount: 0,
    rating: 100,
    isActive: true
  },
  // Rank 9: Code Generation (Already built in Zidni Forge)
  {
    name: "Code Generation (Mason/Hygen)",
    slug: "code-generation",
    description: "Template-based code generation with Mason bricks and Hygen templates",
    longDescription: `The real DNA bank behavior - store your best module patterns once, then stamp them out. Includes:
- Mason brick templates for Flutter modules
- Hygen templates for React/Node components
- Custom template variables and prompts
- Block Assembler integration (already in Zidni Forge)
- Template versioning and sharing`,
    category: "tooling",
    framework: "universal",
    isPerfect10: true,
    rank: 9,
    icon: "🔧",
    color: "#607D8B",
    sourceRepo: "felangel/mason",
    dependencies: JSON.stringify([]),
    files: JSON.stringify([]),
    variables: JSON.stringify([]),
    compatibleWith: JSON.stringify([1, 2, 3, 4, 5, 6, 7, 8]),
    installCount: 0,
    rating: 100,
    isActive: true
  },
  // Rank 10: Guardrails + CI Gates (Already built in Zidni Forge)
  {
    name: "Guardrails + CI Gates",
    slug: "guardrails",
    description: "Constitutional guardrails with locklist/allowlist enforcement and CI gates",
    longDescription: `What makes IDX/Codex behave even when they forget. Includes:
- Constitutional Gatekeeper (already in Zidni Forge)
- Locklist enforcement (files that can never be touched)
- Allowlist enforcement (files permitted for current task)
- Pollution pattern detection
- Pre-commit hooks and CI gates
- Violation logging and learning`,
    category: "tooling",
    framework: "universal",
    isPerfect10: true,
    rank: 10,
    icon: "🛡️",
    color: "#F44336",
    sourceRepo: "zidni/forge",
    dependencies: JSON.stringify([]),
    files: JSON.stringify([]),
    variables: JSON.stringify([]),
    compatibleWith: JSON.stringify([1, 2, 3, 4, 5, 6, 7, 8, 9]),
    installCount: 0,
    rating: 100,
    isActive: true
  }
];

export class DNABankService {
  private userId: number;

  constructor(userId: number) {
    this.userId = userId;
  }

  /**
   * Initialize the DNA Bank with Perfect 10 templates
   */
  async initializePerfect10(): Promise<void> {
    const db = await getDb();
    if (!db) return;

    // Check if already initialized
    const existing = await db.select()
      .from(dnaBankTemplates)
      .where(eq(dnaBankTemplates.isPerfect10, true))
      .limit(1);

    if (existing.length > 0) {
      return; // Already initialized
    }

    // Insert all Perfect 10 templates
    for (const dna of PERFECT_10_DNA) {
      await db.insert(dnaBankTemplates).values(dna);
    }
  }

  /**
   * Get all DNA templates
   */
  async getAllTemplates(): Promise<DnaBankTemplate[]> {
    const db = await getDb();
    if (!db) return [];

    return await db.select()
      .from(dnaBankTemplates)
      .where(eq(dnaBankTemplates.isActive, true))
      .orderBy(dnaBankTemplates.rank);
  }

  /**
   * Get Perfect 10 templates only
   */
  async getPerfect10(): Promise<DnaBankTemplate[]> {
    const db = await getDb();
    if (!db) return [];

    return await db.select()
      .from(dnaBankTemplates)
      .where(and(
        eq(dnaBankTemplates.isPerfect10, true),
        eq(dnaBankTemplates.isActive, true)
      ))
      .orderBy(dnaBankTemplates.rank);
  }

  /**
   * Get a single DNA template by slug
   */
  async getBySlug(slug: string): Promise<DnaBankTemplate | null> {
    const db = await getDb();
    if (!db) return null;

    const results = await db.select()
      .from(dnaBankTemplates)
      .where(eq(dnaBankTemplates.slug, slug))
      .limit(1);

    return results[0] || null;
  }

  /**
   * Get templates by category
   */
  async getByCategory(category: string): Promise<DnaBankTemplate[]> {
    const db = await getDb();
    if (!db) return [];

    return await db.select()
      .from(dnaBankTemplates)
      .where(and(
        eq(dnaBankTemplates.category, category as any),
        eq(dnaBankTemplates.isActive, true)
      ))
      .orderBy(dnaBankTemplates.rank);
  }

  /**
   * Install DNA template to a project
   */
  async installToProject(
    projectId: number,
    dnaTemplateId: number,
    customizations?: Record<string, any>
  ): Promise<{ success: boolean; error?: string }> {
    const db = await getDb();
    if (!db) return { success: false, error: "Database not available" };

    try {
      // Check if already installed
      const existing = await db.select()
        .from(projectDna)
        .where(and(
          eq(projectDna.projectId, projectId),
          eq(projectDna.dnaTemplateId, dnaTemplateId),
          eq(projectDna.isActive, true)
        ))
        .limit(1);

      if (existing.length > 0) {
        return { success: false, error: "DNA already installed on this project" };
      }

      // Install the DNA
      await db.insert(projectDna).values({
        projectId,
        dnaTemplateId,
        customizations: customizations ? JSON.stringify(customizations) : null,
        isActive: true,
      });

      // Log the installation
      await db.insert(dnaInstallHistory).values({
        userId: this.userId,
        projectId,
        dnaTemplateId,
        action: "installed",
        newVersion: "1.0.0",
      });

      // Increment install count
      await db.update(dnaBankTemplates)
        .set({ installCount: sql`${dnaBankTemplates.installCount} + 1` })
        .where(eq(dnaBankTemplates.id, dnaTemplateId));

      return { success: true };
    } catch (error) {
      return { success: false, error: String(error) };
    }
  }

  /**
   * Uninstall DNA from a project
   */
  async uninstallFromProject(
    projectId: number,
    dnaTemplateId: number
  ): Promise<{ success: boolean; error?: string }> {
    const db = await getDb();
    if (!db) return { success: false, error: "Database not available" };

    try {
      await db.update(projectDna)
        .set({ isActive: false })
        .where(and(
          eq(projectDna.projectId, projectId),
          eq(projectDna.dnaTemplateId, dnaTemplateId)
        ));

      await db.insert(dnaInstallHistory).values({
        userId: this.userId,
        projectId,
        dnaTemplateId,
        action: "uninstalled",
      });

      return { success: true };
    } catch (error) {
      return { success: false, error: String(error) };
    }
  }

  /**
   * Get DNA installed on a project
   */
  async getProjectDna(projectId: number): Promise<DnaBankTemplate[]> {
    const db = await getDb();
    if (!db) return [];

    const installed = await db.select()
      .from(projectDna)
      .where(and(
        eq(projectDna.projectId, projectId),
        eq(projectDna.isActive, true)
      ));

    if (installed.length === 0) return [];

    const templateIds = installed.map(p => p.dnaTemplateId);
    
    const templates: DnaBankTemplate[] = [];
    for (const id of templateIds) {
      const results = await db.select()
        .from(dnaBankTemplates)
        .where(eq(dnaBankTemplates.id, id))
        .limit(1);
      if (results[0]) {
        templates.push(results[0]);
      }
    }

    return templates;
  }

  /**
   * Check DNA compatibility
   */
  async checkCompatibility(
    dnaTemplateId: number,
    existingDnaIds: number[]
  ): Promise<{ compatible: boolean; conflicts: string[] }> {
    const db = await getDb();
    if (!db) return { compatible: true, conflicts: [] };

    const template = await db.select()
      .from(dnaBankTemplates)
      .where(eq(dnaBankTemplates.id, dnaTemplateId))
      .limit(1);

    if (!template[0]) {
      return { compatible: false, conflicts: ["Template not found"] };
    }

    const incompatible = template[0].incompatibleWith 
      ? JSON.parse(template[0].incompatibleWith as string) as number[]
      : [];

    const conflicts: string[] = [];
    for (const existingId of existingDnaIds) {
      if (incompatible.includes(existingId)) {
        const conflicting = await db.select()
          .from(dnaBankTemplates)
          .where(eq(dnaBankTemplates.id, existingId))
          .limit(1);
        if (conflicting[0]) {
          conflicts.push(conflicting[0].name);
        }
      }
    }

    return {
      compatible: conflicts.length === 0,
      conflicts,
    };
  }

  /**
   * Get DNA files for generation
   */
  async getDnaFiles(dnaTemplateId: number): Promise<Array<{
    path: string;
    content: string;
    language: string;
  }>> {
    const db = await getDb();
    if (!db) return [];

    const template = await db.select()
      .from(dnaBankTemplates)
      .where(eq(dnaBankTemplates.id, dnaTemplateId))
      .limit(1);

    if (!template[0]) return [];

    return JSON.parse(template[0].files as string);
  }
}

export function createDNABankService(userId: number): DNABankService {
  return new DNABankService(userId);
}
