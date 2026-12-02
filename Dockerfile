# Build único: compila o React e embute o resultado no JAR do Spring Boot.
FROM node:20-alpine AS front
WORKDIR /f
COPY frontend/package*.json ./
RUN npm install
COPY frontend ./
RUN npm run build

FROM maven:3.9-eclipse-temurin-21 AS back
WORKDIR /b
COPY backend/pom.xml .
RUN mvn -q dependency:go-offline
COPY backend/src src
COPY --from=front /f/dist src/main/resources/static
RUN mvn -q package -DskipTests

FROM eclipse-temurin:21-jre
COPY --from=back /b/target/sentrix.jar /app.jar
# -Xmx320m cabe nos 512 MB do plano gratuito do Render
CMD ["java","-Xmx320m","-jar","/app.jar"]
