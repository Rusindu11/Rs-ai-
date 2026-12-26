import 'package:flutter/foundation.dart';
import 'package:flutter_tts/flutter_tts.dart';
import 'package:speech_to_text/speech_to_text.dart';

/// On-device text-to-speech + speech-to-text. Nothing leaves the phone:
/// TTS uses the platform voice engine, STT uses Android's local recognizer.
class VoiceService extends ChangeNotifier {
  VoiceService._();
  static final VoiceService instance = VoiceService._();

  final FlutterTts _tts = FlutterTts();
  final SpeechToText _stt = SpeechToText();

  bool ttsEnabled = false;
  bool _ttsReady = false;
  bool _sttReady = false;
  bool listening = false;

  String _localeFor(String code) {
    switch (code) {
      case 'si':
        return 'si-LK';
      case 'ta':
        return 'ta-IN';
      default:
        return 'en-US';
    }
  }

  void setTtsEnabled(bool on) {
    ttsEnabled = on;
    if (!on) stopSpeaking();
    notifyListeners();
  }

  Future<void> _ensureTts(String localeCode) async {
    if (_ttsReady) return;
    try {
      await _tts.setStartHandler(() {});
      await _tts.setCancelHandler(() {});
      await _tts.setCompletionHandler(() {});
      _ttsReady = true;
    } catch (_) {
      _ttsReady = false;
    }
  }

  /// Speaks [text] with the device voice for [localeCode]. Safe no-op when
  /// TTS is disabled or the engine is unavailable.
  Future<void> speak(String text, String localeCode) async {
    if (!ttsEnabled || text.trim().isEmpty) return;
    try {
      await _ensureTts(localeCode);
      await _tts.stop();
      await _tts.setLanguage(_localeFor(localeCode));
      await _tts.setSpeechRate(0.5);
      await _tts.speak(text.length > 700 ? '${text.substring(0, 700)}…' : text);
    } catch (_) {
      // TTS not available on this device — silently skip.
    }
  }

  Future<void> stopSpeaking() async {
    try {
      await _tts.stop();
    } catch (_) {}
  }

  /// Starts listening; returns true when recognition began. [onFinal] fires
  /// once with the recognized sentence. Returns false if STT is unavailable.
  Future<bool> startListening(String localeCode, void Function(String text) onFinal) async {
    try {
      if (!_sttReady) {
        _sttReady = await _stt.initialize(
          onError: (_) {},
          onStatus: (status) {
            if (status == 'done' || status == 'notListening') {
              listening = false;
              notifyListeners();
            }
          },
        );
      }
      if (!_sttReady) return false;
      final locale = _localeFor(localeCode);
      final available = await _stt.hasPermission;
      if (!available) return false;
      listening = true;
      notifyListeners();
      await _stt.listen(
        localeId: locale,
        partialResults: true,
        cancelOnError: true,
        onResult: (result) {
          if (result.finalResult && result.recognizedWords.trim().isNotEmpty) {
            onFinal(result.recognizedWords.trim());
            listening = false;
            notifyListeners();
          }
        },
      );
      return true;
    } catch (_) {
      listening = false;
      notifyListeners();
      return false;
    }
  }

  Future<void> stopListening() async {
    try {
      await _stt.stop();
    } catch (_) {}
    listening = false;
    notifyListeners();
  }
}
