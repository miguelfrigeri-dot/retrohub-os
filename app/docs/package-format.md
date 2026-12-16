# Pacote do RetroHub (schemaVersion 1)

```
MeuPacote/
├── manifest.json      (obrigatório)
├── artwork/           icon, cover, background, preview (.png .jpg .webp .gif)
├── models/            console.glb ou .gltf
├── theme/             theme.json, imagem, sons (.ogg .wav .mp3)
├── emulator/          opcional
└── README.txt
```

Só essas pastas e arquivos são copiados. Caminhos são relativos; `../`, caminhos absolutos e links para fora são recusados.

## manifest.json
| Campo | Obrigatório | Descrição |
|---|---|---|
| `schemaVersion` | sim | `1` |
| `id` | sim | letras minúsculas, números e hífen; identifica o pacote |
| `name` | sim | nome completo |
| `shortName`, `manufacturer`, `description`, `version` | não | textos |
| `preset` | não | estilo base: default, nes, snes, n64, gamecube, wii, ps2, gameboy |
| `shape` | não | modelo simples se não houver .glb: gamepad, nes, snes, n64, gamecube, wii, ps2, gba |
| `artwork.*` | não | caminhos das imagens |
| `model.path`, `scale`, `rotation` | não | modelo 3D; rotação em graus |
| `theme.file` | não | caminho do theme.json |
| `emulator.mode` | não | `external` (padrão) ou `bundled` |
| `emulator.path` | se bundled | dentro de `emulator/`. No modo external é ignorado: o usuário escolhe |
| `emulator.arguments` | não | lista; variáveis `{rom}`, `{romDir}`, `{romName}` |
| `emulator.fullscreenArgs` | não | argumentos extras para tela cheia |
| `emulator.extensions` | sim | ex.: `[".nes"]` |
| `emulator.version`, `license` | não | informe sempre que incluir um emulador |
| `roms.recursive` | não | padrão `true` (a pasta é escolhida pelo usuário) |

## theme.json
`primary`, `secondary`, `accent`, `text` (#rrggbb), `cardAlpha` 0–1, `radius`, `shadow`, `animation` 0–2,
`font` (pixel, sans, mono, round), `transition` (fade, slide, zoom, none),
`background` e `sounds.hover` / `sounds.select` (caminhos relativos à pasta do theme.json).

Exemplo completo: `examples/RetroHub-Pack`.
