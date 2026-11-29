pipeline {
  agent any
  stages {
    stage('Build image') { steps { sh 'docker build -t vin-parts-mvp:latest .' } }
    stage('Deploy to demo') { steps { sh 'docker compose up -d --build' } }
  }
}
