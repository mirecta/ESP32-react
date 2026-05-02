const { resolve, relative, sep } = require('path');
const { readdirSync, existsSync, unlinkSync, readFileSync, createWriteStream } = require('fs');
const zlib = require('zlib');
const mime = require('mime-types');

const ARDUINO_INCLUDES = "#include <Arduino.h>\n\n";
const OUTPUT_PATH = resolve(__dirname, '../../lib/framework/WWWData.h');
const BUILD_PATH = resolve(__dirname, '../build');
const BYTES_PER_LINE = 20;
const INDENT = "  ";

function getFilesSync(dir, files = []) {
  if (!existsSync(dir)) return files;
  readdirSync(dir, { withFileTypes: true }).forEach(entry => {
    const entryPath = resolve(dir, entry.name);
    if (entry.isDirectory()) {
      getFilesSync(entryPath, files);
    } else {
      files.push(entryPath);
    }
  });
  return files;
}

function cleanAndOpen(path) {
  if (existsSync(path)) {
    unlinkSync(path);
  }
  return createWriteStream(path, { flags: "w+" });
}

function generate() {
  const fileInfo = [];
  const writeStream = cleanAndOpen(OUTPUT_PATH);
  
  try {
    writeStream.write(ARDUINO_INCLUDES);

    const files = getFilesSync(BUILD_PATH);
    
    for (const filePath of files) {
      const readStream = readFileSync(filePath);
      const relativeFilePath = relative(BUILD_PATH, filePath);
      const variable = "ESP_REACT_DATA_" + fileInfo.length;
      const mimeType = mime.lookup(relativeFilePath) || 'application/octet-stream';
      
      writeStream.write("const uint8_t " + variable + "[] PROGMEM = {");
      
      const zipBuffer = zlib.gzipSync(readStream);
      let size = 0;
      
      zipBuffer.forEach((b) => {
        if (!(size % BYTES_PER_LINE)) {
          writeStream.write("\n" + INDENT);
        }
        writeStream.write("0x" + ("00" + b.toString(16).toUpperCase()).substr(-2) + ",");
        size++;
      });
      
      if (size % BYTES_PER_LINE) {
        writeStream.write("\n");
      }
      writeStream.write("};\n\n");
      
      fileInfo.push({
        uri: '/' + relativeFilePath.replace(new RegExp('\\' + sep, 'g'), '/'),
        mimeType,
        variable,
        size
      });
    }

    const generateWWWClass = () => {
      return `typedef std::function<void(const String& uri, const String& contentType, const uint8_t * content, size_t len)> RouteRegistrationHandler;          

class WWWData {
${INDENT}public:
${INDENT.repeat(2)}static void registerRoutes(RouteRegistrationHandler handler) {
${fileInfo.map(file => `${INDENT.repeat(3)}handler("${file.uri}", "${file.mimeType}", ${file.variable}, ${file.size});`).join('\n')}
${INDENT.repeat(2)}}
};
`;
    };

    writeStream.write(generateWWWClass());
    
    console.log(`Successfully generated ${OUTPUT_PATH} with ${fileInfo.length} files.`);
  } finally {
    writeStream.end();
  }
}

generate();
