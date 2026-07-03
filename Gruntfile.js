module.exports = function(grunt) {
    grunt.registerTask('styles', function() {
        const done = this.async();

        import('./scripts/build-css.mjs')
            .then(function() {
                done();
            })
            .catch(function(error) {
                grunt.log.error(error);
                done(false);
            });
    });

    grunt.registerTask('default', ['styles']);
};
