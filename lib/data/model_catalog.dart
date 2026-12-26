import '../core/models.dart';

/// Curated catalog of free open-source GGUF models (4-bit quantized),
/// fetched straight from Hugging Face by the llamadart engine (with
/// resumable downloads, verification and caching built in).

class CatalogModel {
  final String id;
  final String nameEn;
  final String nameSi;
  final String source; // hf:// reference consumed by llamadart
  final String sizeLabel;
  final String ramLabel;
  final String license;
  final bool recommended;

  const CatalogModel({
    required this.id,
    required this.nameEn,
    required this.nameSi,
    required this.source,
    required this.sizeLabel,
    required this.ramLabel,
    required this.license,
    this.recommended = false,
  });
}

const List<CatalogModel> kModelCatalog = [
  CatalogModel(
    id: 'smollm2-135m',
    nameEn: 'SmolLM2 135M (quick test)',
    nameSi: 'SmolLM2 135M (ඉක්මන් test එක)',
    source: 'hf://unsloth/SmolLM2-135M-Instruct-GGUF/SmolLM2-135M-Instruct-Q2_K.gguf',
    sizeLabel: '~0.1 GB',
    ramLabel: '2 GB+',
    license: 'Apache 2.0',
  ),
  CatalogModel(
    id: 'qwen3-0.6b',
    nameEn: 'Qwen3 0.6B Instruct',
    nameSi: 'Qwen3 0.6B Instruct',
    source: 'hf://unsloth/Qwen3-0.6B-GGUF/Qwen3-0.6B-Q4_K_M.gguf',
    sizeLabel: '~0.5 GB',
    ramLabel: '3 GB+',
    license: 'Apache 2.0',
  ),
  CatalogModel(
    id: 'qwen3-1.7b',
    nameEn: 'Qwen3 1.7B Instruct',
    nameSi: 'Qwen3 1.7B Instruct',
    source: 'hf://unsloth/Qwen3-1.7B-GGUF/Qwen3-1.7B-Q4_K_M.gguf',
    sizeLabel: '~1.1 GB',
    ramLabel: '6 GB+',
    license: 'Apache 2.0',
    recommended: true,
  ),
  CatalogModel(
    id: 'gemma3-1b',
    nameEn: 'Gemma 3 1B Instruct',
    nameSi: 'Gemma 3 1B Instruct',
    source: 'hf://unsloth/gemma-3-1b-it-GGUF/gemma-3-1b-it-Q4_K_M.gguf',
    sizeLabel: '~0.8 GB',
    ramLabel: '4 GB+',
    license: 'Google free license',
  ),
  CatalogModel(
    id: 'llama32-1b',
    nameEn: 'Llama 3.2 1B Instruct',
    nameSi: 'Llama 3.2 1B Instruct',
    source: 'hf://unsloth/Llama-3.2-1B-Instruct-GGUF/Llama-3.2-1B-Instruct-Q4_K_M.gguf',
    sizeLabel: '~0.8 GB',
    ramLabel: '4 GB+',
    license: 'Meta free license',
  ),
  CatalogModel(
    id: 'smollm2-1.7b',
    nameEn: 'SmolLM2 1.7B Instruct',
    nameSi: 'SmolLM2 1.7B Instruct',
    source: 'hf://unsloth/SmolLM2-1.7B-Instruct-GGUF/SmolLM2-1.7B-Instruct-Q4_K_M.gguf',
    sizeLabel: '~1.1 GB',
    ramLabel: '6 GB+',
    license: 'Apache 2.0',
  ),
  CatalogModel(
    id: 'smollm3-3b',
    nameEn: 'SmolLM3 3B (newest HuggingFace)',
    nameSi: 'SmolLM3 3B (අලුත්ම HuggingFace)',
    source: 'hf://unsloth/SmolLM3-3B-GGUF/SmolLM3-3B-Q4_K_M.gguf',
    sizeLabel: '~1.9 GB',
    ramLabel: '8 GB+',
    license: 'Apache 2.0',
  ),
  CatalogModel(
    id: 'llama32-3b',
    nameEn: 'Llama 3.2 3B Instruct',
    nameSi: 'Llama 3.2 3B Instruct',
    source: 'hf://unsloth/Llama-3.2-3B-Instruct-GGUF/Llama-3.2-3B-Instruct-Q4_K_M.gguf',
    sizeLabel: '~2.0 GB',
    ramLabel: '8 GB+',
    license: 'Meta free license',
  ),
  CatalogModel(
    id: 'qwen3-4b',
    nameEn: 'Qwen3 4B (flagship quality)',
    nameSi: 'Qwen3 4B (විශිෂ්ටම quality)',
    source: 'hf://unsloth/Qwen3-4B-GGUF/Qwen3-4B-Q4_K_M.gguf',
    sizeLabel: '~2.5 GB',
    ramLabel: '8 GB+',
    license: 'Apache 2.0',
  ),
];

/// Resolves the app default model id to a model source:
/// '' -> null (demo mode), 'imp:<id>' -> imported file path, else catalog hf:// source.
String? resolveModelSource(String defaultModelId, List<ImportedModel> imports) {
  if (defaultModelId.isEmpty) return null;
  if (defaultModelId.startsWith('imp:')) {
    final id = defaultModelId.substring(4);
    for (final m in imports) {
      if (m.id == id) return m.path;
    }
    return null;
  }
  for (final m in kModelCatalog) {
    if (m.id == defaultModelId) return m.source;
  }
  return null;
}

/// Human-readable name for the active model.
String resolveModelName(String defaultModelId, List<ImportedModel> imports, String localeCode) {
  if (defaultModelId.isEmpty) {
    return localeCode == 'si' ? 'ඩිමෝ' : (localeCode == 'ta' ? 'டெமோ' : 'Demo');
  }
  if (defaultModelId.startsWith('imp:')) {
    final id = defaultModelId.substring(4);
    for (final m in imports) {
      if (m.id == id) return m.name;
    }
    return 'imported';
  }
  for (final m in kModelCatalog) {
    if (m.id == defaultModelId) {
      if (localeCode == 'si') return m.nameSi;
      return m.nameEn;
    }
  }
  return defaultModelId;
}
