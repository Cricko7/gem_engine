# gem_engine
game engine on WebGL

## Структура
```
gem_engine/
├── README.md
├── package.json
├── .gitignore
├── webpack.config.js
├── index.html
├── tsconfig.json
└── src/
    ├── engine.ts
    ├── index.ts
    ├── shaders/
    │   ├── vertex.glsl
    │   └── fragment.glsl
    ├── core/
    │   ├── Renderer.ts
    │   └── ShaderProgram.ts
    ├── entities/
    │   └── Entity.ts
    └── utils/
        └── MathUtils.ts

```