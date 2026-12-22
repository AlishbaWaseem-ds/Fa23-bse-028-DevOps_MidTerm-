pipeline {
    agent { label 'fa23-bse-028-linux' }

    options {
        disableConcurrentBuilds()
    }

    // Starts a build when GitHub calls the webhook
    triggers { githubPush() }

    environment {
        IMAGE       = 'assignment-portal'
        IMAGE_TAG   = "${env.BUILD_NUMBER}"
        DOCKER_TEST = "portal-test-docker-${env.BUILD_NUMBER}"
        COMPOSE_TEST = "portal-test-compose-${env.BUILD_NUMBER}"
        // Bonus: set to 'true' after adding the 'dockerhub' credential in Jenkins
        PUSH_IMAGE  = 'false'
    }

    stages {
        stage('Docker Versions') {
            steps {
                sh 'docker version'
                sh 'docker compose version'
            }
        }
        stage('Build') {
            steps {
                sh 'rm -rf reports && mkdir reports'
                sh 'docker build -t $IMAGE:$IMAGE_TAG .'
            }
        }
        stage('Test with Docker') {
            steps {
                // Copy the report out even when the tests fail, then keep the test exit code
                sh '''
                    docker run --name $DOCKER_TEST $IMAGE:$IMAGE_TAG npm run test:junit && rc=0 || rc=$?
                    docker cp $DOCKER_TEST:/tmp/reports/junit.xml reports/junit-docker.xml || true
                    exit $rc
                '''
            }
        }
        stage('Test with Compose') {
            steps {
                sh '''
                    docker compose run -T --name $COMPOSE_TEST test && rc=0 || rc=$?
                    docker cp $COMPOSE_TEST:/tmp/reports/junit.xml reports/junit-compose.xml || true
                    exit $rc
                '''
            }
        }
        stage('Deploy') {
            steps {
                sh 'docker compose up -d --no-build portal'
            }
        }
        stage('Push to Docker Hub') {
            when { environment name: 'PUSH_IMAGE', value: 'true' }
            steps {
                withCredentials([usernamePassword(credentialsId: 'dockerhub',
                        usernameVariable: 'DH_USER', passwordVariable: 'DH_TOKEN')]) {
                    sh '''
                        export DOCKER_CONFIG="$(mktemp -d)"
                        trap 'rm -rf "$DOCKER_CONFIG"' EXIT
                        echo "$DH_TOKEN" | docker login -u "$DH_USER" --password-stdin
                        docker tag $IMAGE:$IMAGE_TAG "$DH_USER/$IMAGE:$GIT_COMMIT"
                        docker push "$DH_USER/$IMAGE:$GIT_COMMIT"
                    '''
                }
            }
        }
        stage('Health Check') {
            steps {
                sh '''
                    id=$(docker compose ps -q portal)
                    for i in $(seq 1 30); do
                        state=$(docker inspect --format '{{.State.Health.Status}}' "$id")
                        echo "Attempt $i: portal is $state"
                        [ "$state" = healthy ] && break
                        sleep 2
                    done
                    [ "$state" = healthy ]
                    curl --fail --silent --show-error http://host.docker.internal:3000/health
                '''
            }
        }
    }

    post {
        always {
            sh 'docker rm -f $DOCKER_TEST $COMPOSE_TEST >/dev/null 2>&1 || true'
            junit testResults: 'reports/*.xml', allowEmptyResults: true
        }
    }
}
