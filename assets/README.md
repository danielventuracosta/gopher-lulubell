# Assets

Esta pasta contém as imagens e recursos visuais da landing page.

## Imagens necessárias:

1. **gopher-main.png** ou **gopher-main.jpg**
   - Imagem principal do Gopher pelúcia
   - Dimensões recomendadas: 800x800px
   - Formato: PNG com fundo transparente ou JPG de alta qualidade

2. **gopher-detail-1.jpg** (opcional)
   - Foto de detalhe mostrando a qualidade artesanal

3. **gopher-detail-2.jpg** (opcional)
   - Foto de diferentes ângulos

## Como substituir os placeholders:

No arquivo `index.html`, localize a seção:

```html
<div class="product-image-placeholder">
    <!-- Substitua todo este bloco por: -->
    <img src="assets/gopher-main.png" alt="Gopher Pelúcia Artesanal">
</div>
```

## Otimização de imagens:

- Comprimir imagens para web (use TinyPNG ou similar)
- Manter qualidade acima de 85%
- Formatos recomendados: WebP (moderno) ou JPG (compatibilidade)
- Adicionar atributos `loading="lazy"` para performance
