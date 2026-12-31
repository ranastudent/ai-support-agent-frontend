plugins {
    id("com.android.application")
}

android {
    namespace = "io.github.ranastudent.aisupportagent"
    compileSdk = 36
    defaultConfig {
        applicationId = "io.github.ranastudent.aisupportagent"
        minSdk = 23
        targetSdk = 36
        // Android installs an update only when this number is higher.
        versionCode = 1
        versionName = "1.0"
    }
    buildTypes {
        release {
            isMinifyEnabled = true
        }
    }
}

dependencies {
    implementation("com.google.androidbrowserhelper:androidbrowserhelper:2.8.0")
}
