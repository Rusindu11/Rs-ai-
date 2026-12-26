import 'package:llamadart/llamadart.dart';

/// Owns the single LlamaEngine instance. Models are downloaded, verified,
/// cached and run entirely on-device by llamadart (llama.cpp).
class LlmEngineService {
  LlmEngineService._();
  static final LlmEngineService instance = LlmEngineService._();

  LlamaEngine? _engine;
  String? _loadedKey;

  bool get isModelLoaded => _engine != null;
  String? get loadedKey => _loadedKey;

  /// Loads (and if needed downloads) the model at [source]. Replaces any
  /// previously loaded model. Progress fraction (0..1) or null is reported
  /// through [onProgress] while downloading.
  Future<void> loadModel(
    String source, {
    required void Function(double? fraction) onProgress,
    int contextSize = 2048,
  }) async {
    await unload();
    final engine = await LlamaEngine.load(
      LlamaModel(ModelSource.parse(source)),
      params: ModelParams(contextSize: contextSize, gpuLayers: 0),
      onProgress: (progress) => onProgress(progress.fraction),
    );
    _engine = engine;
    _loadedKey = source;
  }

  Future<void> unload() async {
    final e = _engine;
    _engine = null;
    _loadedKey = null;
    if (e != null) {
      await e.dispose();
    }
  }

  /// Streams a chat completion as text pieces (token-by-token on the UI side).
  /// Cancel by cancelling the subscription.
  Stream<String> generateStream(List<LlamaChatMessage> messages, GenerationParams params) {
    final engine = _engine;
    if (engine == null) {
      throw StateError('No model loaded');
    }
    return engine.create(messages, params: params).map((chunk) => chunk.text);
  }
}
