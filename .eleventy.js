const UglifyJS = require("uglify-js");
const htmlmin = require("html-minifier");

module.exports = function (eleventyConfig) {
  // Static assets passthrough (real repo images, demo videos, resume PDF, favicon)
  eleventyConfig.addPassthroughCopy("src/site/assets");
  eleventyConfig.addPassthroughCopy("src/site/css");
  eleventyConfig.addPassthroughCopy("src/site/js");

  // Minify JS filter (mirrors rafaelconde setup)
  eleventyConfig.addFilter("jsmin", function (code) {
    const minified = UglifyJS.minify(code);
    if (minified.error) {
      console.warn("UglifyJS warning:", minified.error);
      return code;
    }
    return minified.code;
  });

  // Minify HTML output
  eleventyConfig.addTransform("htmlmin", function (content, outputPath) {
    if (outputPath && outputPath.endsWith(".html")) {
      return htmlmin.minify(content, {
        useShortDoctype: true,
        removeComments: true,
        collapseWhitespace: true,
        minifyCSS: true,
        minifyJS: true,
      });
    }
    return content;
  });

  return {
    dir: {
      input: "src/site",
      output: "dist",
    },
    templateFormats: ["njk", "md", "11ty.js"],
    htmlTemplateEngine: "njk",
    markdownTemplateEngine: "njk",
    passthroughFileCopy: true,
  };
};
