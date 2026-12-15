// CloudFront Function (runtime cloudfront-js-2.0), evento viewer-request.
//
// La landing es un SPA publicado en S3 bajo /home/. Las rutas de la app
// (/home/auctions, /home/vehicles/<código>, /home/lots/<código>…) no existen como
// objetos en el bucket: esta función reescribe toda URI de /home/* SIN extensión de
// archivo a /home/index.html, y el enrutador de la app resuelve la vista.
// Los archivos reales (/home/assets/*.js, imágenes, favicon…) pasan sin cambios.
//
// Asociarla SOLO al comportamiento (cache behavior) de /home*, nunca al de /api*.
// oxlint-disable-next-line no-unused-vars -- CloudFront llama a handler()
function handler(event) {
  var request = event.request;
  var uri = request.uri;

  if (uri === "/home") {
    return {
      statusCode: 301,
      statusDescription: "Moved Permanently",
      headers: { location: { value: "/home/" + queryString(request.querystring) } },
    };
  }

  if (uri.indexOf("/home/") !== 0) return request;

  var last = uri.substring(uri.lastIndexOf("/") + 1);
  if (last.indexOf(".") === -1) {
    request.uri = "/home/index.html";
  }
  return request;
}

// Conserva la query (?utm_source=…) en la redirección: CloudFront la entrega como objeto.
function queryString(qs) {
  var parts = [];
  for (var key in qs) {
    var item = qs[key];
    var values = item.multiValue ? item.multiValue : [item];
    for (var i = 0; i < values.length; i++) {
      parts.push(values[i].value === "" ? key : key + "=" + values[i].value);
    }
  }
  return parts.length ? "?" + parts.join("&") : "";
}
