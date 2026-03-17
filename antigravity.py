import os
from flask import Flask, render_template

# Configurar la aplicación Flask para usar el directorio actual como origen de archivos estáticos y plantillas
app = Flask(__name__, static_folder='.', static_url_path='', template_folder='.')

@app.route('/')
def index():
    return render_template('index.html')

if __name__ == '__main__':
    # Usar el puerto proporcionado por Railway o 5000 por defecto
    port = int(os.environ.get('PORT', 5000))
    # host='0.0.0.0' es crucial para que Railway pueda exponer la aplicación
    app.run(host='0.0.0.0', port=port)
